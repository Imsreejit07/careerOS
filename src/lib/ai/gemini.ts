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

const MODEL_FLASH = "gemini-2.5-flash";
const MODEL_FLASH_LITE = "gemini-2.5-flash-lite";
const GROQ_MODEL = "llama-3.3-70b-versatile";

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

function getCooldownRemainingSec(models: string[]): number {
  const now = Date.now();
  let minRemaining = Infinity;
  for (const m of models) {
    const until = modelCooldownUntil.get(m);
    if (until && until > now) {
      minRemaining = Math.min(minRemaining, Math.ceil((until - now) / 1000));
    }
  }
  return Number.isFinite(minRemaining) ? Math.max(1, minRemaining) : 30;
}

function parseRetryAfterMs(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  const secMatch = msg.match(/retry[-_\s]?(?:in|after)?[:\s]*(\d+(?:\.\d+)?)\s*s/i);
  if (secMatch) {
    return Math.min(120_000, Math.max(10_000, Math.ceil(parseFloat(secMatch[1]) * 1000)));
  }
  return 45_000;
}

function markModelCooldown(model: string, err: unknown): void {
  const cooldownMs = parseRetryAfterMs(err);
  modelCooldownUntil.set(model, Date.now() + cooldownMs);
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /rate|quota|429|resource_exhausted/i.test(msg);
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /fetch|network|econn|500|503|unavailable|timeout/i.test(msg);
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
 * with bounded jittered retries so traffic spikes never amplify 429 storms.
 */
async function generateWithFallback(
  options: GenerateOptions,
  models: string[]
): Promise<GenerateContentResponse> {
  const keys = getApiKeys();
  if (keys.length === 0) {
    throw new AIError("GEMINI_API_KEY is not configured.", "no_api_key");
  }

  const client = getPooledClient(keys[0]);
  const availableModels = models.filter((m) => !isModelCoolingDown(m));
  if (availableModels.length === 0) {
    const waitSec = getCooldownRemainingSec(models);
    throw new AIError(
      `AI capacity is temporarily busy. Please retry in ${waitSec}s.`,
      "rate_limit",
      waitSec
    );
  }

  let lastErr: unknown = null;

  for (const model of availableModels) {
    let delay = 500;
    for (let attempt = 0; attempt < 2; attempt++) {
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
          // Put this model on cooldown immediately and fall through to next model
          markModelCooldown(model, err);
          break;
        }
        if (isTransientError(err) && attempt === 0) {
          const jitter = Math.random() * 350;
          await new Promise((resolve) => setTimeout(resolve, delay + jitter));
          delay = 1200;
          continue;
        }
        break;
      }
    }
  }

  if (isRateLimitError(lastErr)) {
    const waitSec = getCooldownRemainingSec(models);
    throw new AIError(
      `AI rate limit reached. Please retry in ${waitSec}s.`,
      "rate_limit",
      waitSec
    );
  }
  if (isTransientError(lastErr)) {
    throw new AIError("Network error contacting the AI service. Please try again.", "network");
  }
  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  throw new AIError(`AI request failed: ${msg}`, "unknown");
}

/**
 * Optional zero-cost fallback via Groq REST API (only runs when GROQ_API_KEY is set
 * and Gemini models are rate-limited / cooling down).
 */
async function callGroqJsonFallback(system: string, user: string): Promise<string | null> {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${groqKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.3,
        max_tokens: 4096,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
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
    const models = preferQuality
      ? [MODEL_FLASH, MODEL_FLASH_LITE]
      : [MODEL_FLASH_LITE, MODEL_FLASH];

    const callModel = async (instructionUser: string): Promise<string> => {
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
        if (!text.trim()) {
          throw new AIError("The model returned an empty response.", "empty");
        }
        return text;
      } catch (err) {
        if (err instanceof AIError && (err.code === "rate_limit" || err.code === "no_api_key")) {
          const groqRaw = await callGroqJsonFallback(system, instructionUser);
          if (groqRaw) return groqRaw;
        }
        throw err;
      }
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
        const retryRaw = await callModel(corrective);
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
    [MODEL_FLASH, MODEL_FLASH_LITE]
  );
  const text = result.text ?? "";
  if (!text || text.trim().length < 30) {
    throw new Error("We couldn't extract any readable text from the scanned PDF.");
  }
  return text;
}

/**
 * Transcribe audio verbal recording using Gemini Multimodal capabilities.
 */
export async function transcribeAudioWithGemini(buffer: Buffer, mimeType: string): Promise<string> {
  const cleanMime = mimeType.split(";")[0].trim();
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
    [MODEL_FLASH, MODEL_FLASH_LITE]
  );
  const text = result.text ?? "";
  if (!text || text.trim().length === 0) {
    throw new Error("We couldn't extract any readable text from the audio recording.");
  }
  return text.trim();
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
      [MODEL_FLASH, MODEL_FLASH_LITE]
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
