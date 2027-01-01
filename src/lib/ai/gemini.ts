import { GoogleGenAI, type ContentListUnion, type GenerateContentResponse } from "@google/genai";
import { z } from "zod";
import type { ZodTypeAny } from "zod";
import type { AnalysisType } from "@/types";
import { hashInput } from "@/lib/utils";
import {
  speechAnalysisPrompt,
  codingOcrPrompt,
  systemDesignSimulationPrompt,
  cvQuestResumePrompt,
} from "./prompts";
import {
  SpeechAnalysisSchema,
  CodingOcrSolverSchema,
  SystemDesignSimulationSchema,
  CVQuestResumeQuestionsSchema,
  type SpeechAnalysisParsed,
  type CodingOcrSolverParsed,
  type SystemDesignSimulationParsed,
  type CVQuestResumeQuestionsParsed,
} from "./schemas";

// ============================================================================
// Proxima AI client wrapper (@google/genai + optional free Groq fallback).
// Optimizations for zero-cost production resilience:
//   - Pooled GoogleGenAI client instances (no per-request reconstruction).
//   - Smart model routing: gemini-2.5-flash-lite for light JSON/text tasks
//     (higher free quota & faster), gemini-2.5-flash for multimodal/complex.
//   - Per-model cooldown circuit breaker to avoid hammering a 429'd model.
//   - In-flight request deduplication (concurrent identical calls share 1 run).
//   - Optional free Groq REST fallback when GROQ_API_KEY is configured.
//   - Structured JSON generation with Zod validation + 1 corrective retry.
// ============================================================================

export class AIError extends Error {
  constructor(
    message: string,
    readonly code:
      | "no_api_key"
      | "invalid_json"
      | "schema_validation"
      | "rate_limit"
      | "empty"
      | "network"
      | "unknown" = "unknown",
    readonly retryAfterSec?: number
  ) {
    super(message);
    this.name = "AIError";
  }
}

// Separate model families each carry independent Gemini free-tier quota buckets.
// Verified live on this API key (200 OK).
const TEXT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-2.5-flash",
];

const QUALITY_AND_MEDIA_MODELS = [
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
];

// Verified live on configured Groq keys (200 OK with strict JSON mode).
const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
];
const GROQ_WHISPER_MODELS = ["whisper-large-v3-turbo", "whisper-large-v3"];
const CEREBRAS_MODEL = "llama-3.3-70b";
const OPENROUTER_FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "z-ai/glm-5.3:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
];

let groqKeyCursor = 0;

function getGroqApiKeys(): string[] {
  const raw: string[] = [];
  if (process.env.GROQ_API_KEY?.trim()) raw.push(process.env.GROQ_API_KEY.trim());
  if (process.env.GROQ_API_KEY_2?.trim()) raw.push(process.env.GROQ_API_KEY_2.trim());
  if (process.env.GROQ_API_KEYS?.trim()) {
    for (const part of process.env.GROQ_API_KEYS.split(",")) {
      const k = part.trim();
      if (k) raw.push(k);
    }
  }
  return Array.from(new Set(raw));
}

function getRotatedGroqKeys(): string[] {
  const keys = getGroqApiKeys();
  if (keys.length <= 1) return keys;
  const start = groqKeyCursor % keys.length;
  groqKeyCursor = (groqKeyCursor + 1) % keys.length;
  return [...keys.slice(start), ...keys.slice(0, start)];
}

const clientPool = new Map<string, GoogleGenAI>();
const modelCooldownUntil = new Map<string, number>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function getApiKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) {
    keys.push(process.env.GEMINI_API_KEY.trim());
  }
  return keys;
}

function getPooledClient(apiKey: string): GoogleGenAI {
  let client = clientPool.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({ apiKey });
    clientPool.set(apiKey, client);
  }
  return client;
}

function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

const providerCooldownUntil = new Map<string, number>();

function isBucketCoolingDown(bucketKey: string): boolean {
  const until = providerCooldownUntil.get(bucketKey);
  if (!until) return false;
  if (Date.now() >= until) {
    providerCooldownUntil.delete(bucketKey);
    return false;
  }
  return true;
}

function markBucketCooldown(bucketKey: string, ms: number): void {
  providerCooldownUntil.set(bucketKey, Date.now() + ms);
}

function parseRetryAfterMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  const secMatch = msg.match(/retry[-_\s]?(?:in|after)?[:\s]*(\d+(?:\.\d+)?)\s*s/i);
  if (secMatch) {
    // Keep per-model cooldown tight so we re-probe recovered models quickly
    return Math.min(20_000, Math.max(6_000, Math.ceil(parseFloat(secMatch[1]) * 1000)));
  }
  return 12_000;
}

function markModelCooldown(model: string, err: unknown): void {
  modelCooldownUntil.set(model, Date.now() + parseRetryAfterMs(err));
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /rate|quota|429|resource_exhausted/i.test(msg);
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /fetch|network|econn|500|503|unavailable|timeout|overloaded/i.test(msg);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface GenerateOptions {
  contents: ContentListUnion;
  systemInstruction?: string;
  responseMimeType?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
}

/**
 * Calls candidate Gemini models in priority order, skipping models on cooldown,
 * failing fast on 429s so backup providers can take over immediately.
 */
async function generateWithFallback(
  options: GenerateOptions,
  models: string[],
  ignoreCooldowns = false
): Promise<GenerateContentResponse> {
  const keys = getApiKeys();
  if (keys.length === 0) {
    throw new AIError("GEMINI_API_KEY is not configured.", "no_api_key");
  }

  const client = getPooledClient(keys[0]);
  const availableModels = ignoreCooldowns
    ? models
    : models.filter((m) => !isModelCoolingDown(m));

  if (availableModels.length === 0) {
    throw new AIError("AI providers are momentarily busy. Please try again shortly.", "rate_limit");
  }

  let lastErr: unknown = null;

  for (const model of availableModels) {
    try {
      return await client.models.generateContent({
        model,
        contents: options.contents,
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature,
          topP: options.topP,
          maxOutputTokens: options.maxOutputTokens,
          responseMimeType: options.responseMimeType,
        },
      });
    } catch (err) {
      lastErr = err;
      if (isRateLimitError(err)) {
        markModelCooldown(model, err);
        continue;
      }
      if (isTransientError(err)) {
        markModelCooldown(model, err);
        continue;
      }
      continue;
    }
  }

  if (isRateLimitError(lastErr)) {
    throw new AIError("AI providers are momentarily busy. Please try again shortly.", "rate_limit");
  }
  if (isTransientError(lastErr)) {
    throw new AIError("Network error contacting the AI service. Please try again.", "network");
  }
  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  throw new AIError(`AI request failed: ${msg}`, "unknown");
}

interface OpenAiCompatResult {
  text: string | null;
  status: number;
  errorText: string;
}

/**
 * Generic OpenAI-compatible JSON fallback caller (zero dependencies).
 */
async function callOpenAiCompatJson(
  url: string,
  apiKey: string,
  model: string,
  system: string,
  user: string,
  forceJsonObject = true
): Promise<OpenAiCompatResult> {
  const attempt = async (useJsonFormat: boolean): Promise<OpenAiCompatResult> => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20_000);
      const body: Record<string, unknown> = {
        model,
        temperature: 0.3,
        max_tokens: 4096,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      };
      if (useJsonFormat) {
        body.response_format = { type: "json_object" };
      }
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      if (!res.ok) {
        const errorText = await res.text().catch(() => "");
        return { text: null, status: res.status, errorText };
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data?.choices?.[0]?.message?.content?.trim() || null;
      return { text, status: res.status, errorText: "" };
    } catch (err) {
      return {
        text: null,
        status: 0,
        errorText: err instanceof Error ? err.message : String(err),
      };
    }
  };

  const first = await attempt(forceJsonObject);
  // If a provider rejected strict json_object format (HTTP 400), retry once in plain JSON-instructed mode
  if (!first.text && forceJsonObject && first.status === 400) {
    return attempt(false);
  }
  return first;
}

/**
 * Multi-provider free fallback chain with per-bucket cooldown tracking:
 *   1. Groq (rotates across all configured GROQ_API_KEY* keys x 3 live models)
 *   2. Cerebras (if CEREBRAS_API_KEY is configured)
 *   3. OpenRouter free models (with smart daily-limit backoff)
 */
async function callFreeProviderFallbacks(
  system: string,
  user: string,
  ignoreCooldowns = false
): Promise<string | null> {
  const groqKeys = getRotatedGroqKeys();
  for (let i = 0; i < groqKeys.length; i++) {
    const groqKey = groqKeys[i];
    const keyTag = groqKey.slice(-6);
    for (const model of GROQ_MODELS) {
      const bucket = `groq:${keyTag}:${model}`;
      if (!ignoreCooldowns && isBucketCoolingDown(bucket)) continue;

      const res = await callOpenAiCompatJson(
        "https://api.groq.com/openai/v1/chat/completions",
        groqKey,
        model,
        system,
        user,
        true
      );
      if (res.text) return res.text;
      if (res.status === 429 || res.status >= 500 || res.status === 0) {
        markBucketCooldown(bucket, res.status === 429 ? 12_000 : 8_000);
      }
    }
  }

  const cerebrasKey = process.env.CEREBRAS_API_KEY?.trim();
  if (cerebrasKey) {
    const bucket = `cerebras:${CEREBRAS_MODEL}`;
    if (ignoreCooldowns || !isBucketCoolingDown(bucket)) {
      const res = await callOpenAiCompatJson(
        "https://api.cerebras.ai/v1/chat/completions",
        cerebrasKey,
        CEREBRAS_MODEL,
        system,
        user,
        true
      );
      if (res.text) return res.text;
      if (res.status === 429 || res.status >= 500 || res.status === 0) {
        markBucketCooldown(bucket, 12_000);
      }
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const orDailyBucket = "openrouter:daily";
  if (openRouterKey && (ignoreCooldowns || !isBucketCoolingDown(orDailyBucket))) {
    for (const model of OPENROUTER_FREE_MODELS) {
      const bucket = `openrouter:${model}`;
      if (!ignoreCooldowns && isBucketCoolingDown(bucket)) continue;

      const res = await callOpenAiCompatJson(
        "https://openrouter.ai/api/v1/chat/completions",
        openRouterKey,
        model,
        system,
        user,
        false
      );
      if (res.text) return res.text;
      if (/free-models-per-day/i.test(res.errorText)) {
        markBucketCooldown(orDailyBucket, 5 * 60_000);
        break;
      }
      if (res.status === 429 || res.status >= 500 || res.status === 0) {
        markBucketCooldown(bucket, 15_000);
      }
    }
  }

  return null;
}

/**
 * Strip markdown code fences and leading/trailing prose that models sometimes add.
 */
function extractJson(raw: string): string {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    text = text.slice(first, last + 1);
  }
  return text.trim();
}

interface RunOptions {
  type: AnalysisType;
  system: string;
  user: string;
  schema: ZodTypeAny;
  preferQuality?: boolean;
}

/**
 * Core structured JSON runner with in-flight deduplication, model fallback,
 * optional Groq fallback, and one automatic corrective retry on parse failure.
 */
export async function runStructured<T>({
  type,
  system,
  user,
  schema,
  preferQuality = false,
}: RunOptions): Promise<T> {
  const dedupeKey = await hashInput(type, preferQuality ? "q" : "l", system.slice(0, 200), user);
  const existing = inFlightRequests.get(dedupeKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const execution = (async (): Promise<T> => {
    const models = preferQuality ? QUALITY_AND_MEDIA_MODELS : TEXT_MODELS;

    const callModel = async (
      instructionUser: string,
      preferFallback = false
    ): Promise<string> => {
      if (preferFallback) {
        const fb = await callFreeProviderFallbacks(system, instructionUser, false);
        if (fb) return fb;
      }

      try {
        const result = await generateWithFallback(
          {
            contents: instructionUser,
            systemInstruction: system,
            temperature: 0.4,
            topP: 0.9,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
          models
        );
        const text = result.text ?? "";
        if (text.trim()) return text;
      } catch {
        // Fall straight through to free backup providers on ANY Gemini error
      }

      const fallbackRaw = await callFreeProviderFallbacks(system, instructionUser, false);
      if (fallbackRaw) return fallbackRaw;

      // Silent auto-recovery: brief pause then force-probe freshest backup + top Gemini model once
      await sleep(1_600);
      const recoveredFallback = await callFreeProviderFallbacks(system, instructionUser, true);
      if (recoveredFallback) return recoveredFallback;

      try {
        const recoveredGemini = await generateWithFallback(
          {
            contents: instructionUser,
            systemInstruction: system,
            temperature: 0.4,
            topP: 0.9,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
          models.slice(0, 2),
          true
        );
        const text = recoveredGemini.text ?? "";
        if (text.trim()) return text;
      } catch {
        // Handled below with calm timer-free error
      }

      throw new AIError(
        "AI providers are momentarily busy. Please try again in a moment.",
        "rate_limit"
      );
    };

    const raw = await callModel(user);

    try {
      const json = JSON.parse(extractJson(raw));
      return schema.parse(json) as T;
    } catch (err) {
      const reason =
        err instanceof z.ZodError
          ? `Schema validation failed: ${err.errors
              .slice(0, 4)
              .map((e) => `${e.path.join(".")}: ${e.message}`)
              .join("; ")}`
          : `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`;

      try {
        const corrective = `${user}\n\nYour previous response was invalid (${reason}). Output ONLY a valid JSON object matching the exact schema, no extra text.`;
        // Route corrective retry through Groq/backup pool first for speed and clean JSON
        const retryRaw = await callModel(corrective, true);
        const retryJson = JSON.parse(extractJson(retryRaw));
        return schema.parse(retryJson) as T;
      } catch (retryErr) {
        if (retryErr instanceof z.ZodError) {
          throw new AIError(
            `AI output did not match expected format after retry: ${retryErr.errors
              .slice(0, 3)
              .map((e) => e.message)
              .join("; ")}`,
            "schema_validation"
          );
        }
        if (retryErr instanceof AIError) throw retryErr;
        throw new AIError(
          `AI output could not be parsed after retry: ${
            retryErr instanceof Error ? retryErr.message : String(retryErr)
          }`,
          "invalid_json"
        );
      }
    }
  })();

  inFlightRequests.set(dedupeKey, execution);
  try {
    return await execution;
  } finally {
    inFlightRequests.delete(dedupeKey);
  }
}

/**
 * Fallback OCR using Gemini Multimodal capability to extract text from scanned PDFs.
 */
export async function extractPdfTextWithGemini(buffer: Buffer): Promise<string> {
  const result = await generateWithFallback(
    {
      contents: [
        {
          inlineData: {
            data: buffer.toString("base64"),
            mimeType: "application/pdf",
          },
        },
        {
          text: "Perform optical character recognition (OCR) and extract all text from this resume PDF. Maintain the structural layout and return only the extracted text.",
        },
      ],
    },
    QUALITY_AND_MEDIA_MODELS
  );
  const text = result.text ?? "";
  if (!text || text.trim().length < 30) {
    throw new Error("We couldn't extract any readable text from the scanned PDF.");
  }
  return text;
}

async function transcribeAudioWithGroq(buffer: Buffer, mimeType: string): Promise<string | null> {
  const groqKeys = getRotatedGroqKeys();
  if (groqKeys.length === 0) return null;

  const cleanMime = mimeType.split(";")[0].trim() || "audio/webm";
  const ext = cleanMime.includes("wav")
    ? "wav"
    : cleanMime.includes("mp4") || cleanMime.includes("m4a")
      ? "m4a"
      : cleanMime.includes("mpeg") || cleanMime.includes("mp3")
        ? "mp3"
        : cleanMime.includes("ogg")
          ? "ogg"
          : "webm";

  for (const groqKey of groqKeys) {
    for (const model of GROQ_WHISPER_MODELS) {
      try {
        const form = new FormData();
        const blob = new Blob([new Uint8Array(buffer)], { type: cleanMime });
        form.append("file", blob, `audio.${ext}`);
        form.append("model", model);
        form.append("response_format", "json");

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 30_000);
        const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: form,
          signal: controller.signal,
          cache: "no-store",
        });
        clearTimeout(timer);

        if (!res.ok) continue;
        const data = (await res.json()) as { text?: string };
        const text = data?.text?.trim();
        if (text) return text;
      } catch {
        continue;
      }
    }
  }
  return null;
}

/**
 * Transcribe audio verbal recording using Gemini Multimodal capabilities,
 * falling back to Groq Whisper when Gemini is rate-limited.
 */
export async function transcribeAudioWithGemini(buffer: Buffer, mimeType: string): Promise<string> {
  const cleanMime = mimeType.split(";")[0].trim();
  try {
    const result = await generateWithFallback(
      {
        contents: [
          {
            inlineData: {
              data: buffer.toString("base64"),
              mimeType: cleanMime,
            },
          },
          {
            text: "Transcribe the spoken audio in this verbal interview response. Return ONLY the literal transcript without any additional introduction, commentary, or formatting.",
          },
        ],
      },
      QUALITY_AND_MEDIA_MODELS
    );
    const text = result.text ?? "";
    if (!text || text.trim().length === 0) {
      throw new Error("We couldn't extract any readable text from the audio recording.");
    }
    return text.trim();
  } catch (err) {
    if (err instanceof AIError && (err.code === "rate_limit" || err.code === "no_api_key")) {
      const whisperText = await transcribeAudioWithGroq(buffer, mimeType);
      if (whisperText) return whisperText;
    }
    throw err;
  }
}

export async function runSpeechAnalysis(
  question: string,
  transcript: string
): Promise<SpeechAnalysisParsed> {
  const { system, user } = speechAnalysisPrompt(question, transcript);
  return runStructured<SpeechAnalysisParsed>({
    type: "interview_prep",
    system,
    user,
    schema: SpeechAnalysisSchema,
  });
}

function sanitizeCode(code: string): string {
  return code
    .replace(/\u00a0/g, " ")
    .replace(/\u200b/g, "")
    .replace(/\r\n/g, "\n");
}

export async function runCodingOcrSolve(imageBase64: string): Promise<CodingOcrSolverParsed> {
  const { system, user } = codingOcrPrompt();

  const callVision = async (instructionUser: string): Promise<string> => {
    const result = await generateWithFallback(
      {
        contents: [
          {
            inlineData: {
              data: imageBase64,
              mimeType: "image/png",
            },
          },
          { text: instructionUser },
        ],
        systemInstruction: system,
        temperature: 0.4,
        topP: 0.9,
        maxOutputTokens: 4096,
        responseMimeType: "application/json",
      },
      QUALITY_AND_MEDIA_MODELS
    );
    const text = result.text ?? "";
    if (!text.trim()) {
      throw new AIError("The model returned an empty response.", "empty");
    }
    return text;
  };

  const raw = await callVision(user);

  try {
    const json = JSON.parse(extractJson(raw));
    const parsed = CodingOcrSolverSchema.parse(json);
    parsed.codeSolutions = parsed.codeSolutions.map((sol) => ({
      ...sol,
      code: sanitizeCode(sol.code),
    }));
    return parsed;
  } catch (err) {
    const reason =
      err instanceof z.ZodError
        ? `Schema validation failed: ${err.errors
            .slice(0, 4)
            .map((e) => `${e.path.join(".")}: ${e.message}`)
            .join("; ")}`
        : `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`;

    const corrective = `${user}\n\nYour previous response was invalid (${reason}). Output ONLY a valid JSON object matching the exact schema, no extra text.`;
    const retryRaw = await callVision(corrective);
    const retryJson = JSON.parse(extractJson(retryRaw));
    const parsed = CodingOcrSolverSchema.parse(retryJson);
    parsed.codeSolutions = parsed.codeSolutions.map((sol) => ({
      ...sol,
      code: sanitizeCode(sol.code),
    }));
    return parsed;
  }
}

export async function runSystemDesignSimulation(
  topologyJson: string,
  loadQps: number
): Promise<SystemDesignSimulationParsed> {
  const { system, user } = systemDesignSimulationPrompt(topologyJson, loadQps);
  return runStructured<SystemDesignSimulationParsed>({
    type: "interview_prep",
    system,
    user,
    schema: SystemDesignSimulationSchema,
    preferQuality: true,
  });
}

export async function runCVQuestResumeQuestions(
  resumeText: string
): Promise<CVQuestResumeQuestionsParsed> {
  const { system, user } = cvQuestResumePrompt(resumeText);
  return runStructured<CVQuestResumeQuestionsParsed>({
    type: "interview_prep",
    system,
    user,
    schema: CVQuestResumeQuestionsSchema,
  });
}
