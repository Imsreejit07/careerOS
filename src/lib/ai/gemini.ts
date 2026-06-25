import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import type { ZodTypeAny } from "zod";
import type { AnalysisType } from "@/types";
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
// Gemini client wrapper.
// Responsibilities:
//   - Single shared client instance.
//   - Structured JSON generation with schema validation.
//   - One automatic retry on validation/parse failure.
//   - Graceful, typed errors.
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
      | "unknown" = "unknown"
  ) {
    super(message);
    this.name = "AIError";
  }
}

function getKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GEMINI_API_KEY) {
    keys.push(process.env.GEMINI_API_KEY);
  }
  for (let i = 1; i <= 10; i++) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (key) {
      keys.push(key);
    }
  }
  return keys;
}

let activeKeyIndex = 0;

function getClient(rotate = false): GoogleGenerativeAI {
  const keys = getKeys();
  if (keys.length === 0) {
    throw new AIError("GEMINI_API_KEY is not set.", "no_api_key");
  }
  if (rotate) {
    activeKeyIndex = (activeKeyIndex + 1) % keys.length;
    console.log(`Rotating to Gemini API Key index ${activeKeyIndex}...`);
  }
  const key = keys[activeKeyIndex];
  return new GoogleGenerativeAI(key);
}

class RequestQueue {
  private queue: (() => Promise<unknown>)[] = [];
  private processing = false;
  private lastCompletedTime = 0;
  private minInterval = 4500; // Force at least 4.5 seconds between completions

  async add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const now = Date.now();
          const elapsed = now - this.lastCompletedTime;
          if (elapsed < this.minInterval) {
            const delay = this.minInterval - elapsed;
            console.warn(`[AI QUEUE] Pacing request. Sleeping for ${delay}ms...`);
            await new Promise((r) => setTimeout(r, delay));
          }
          const res = await fn();
          this.lastCompletedTime = Date.now();
          resolve(res);
        } catch (err) {
          this.lastCompletedTime = Date.now();
          reject(err);
        }
      });
      this.processNext();
    });
  }

  private async processNext() {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;
    const next = this.queue.shift();
    if (next) {
      try {
        await next();
      } catch {
        // Handled within promise wrappers
      }
    }
    this.processing = false;
    this.processNext();
  }
}

const aiRequestQueue = new RequestQueue();

const MODEL = "gemini-3.1-flash-lite"; // free-tier capable, fast, structured-output friendly

type ModelType = ReturnType<GoogleGenerativeAI["getGenerativeModel"]>;
type PromptType = Parameters<ModelType["generateContent"]>[0];
type GenerateContentResult = Awaited<ReturnType<ModelType["generateContent"]>>;

/**
 * Retries a Gemini API call with exponential backoff and random jitter if it hits a 429 rate limit
 * or transient network errors. Uses a global request queue to space requests by at least 4.5 seconds.
 */
async function generateContentWithRetry(
  model: ModelType,
  prompt: PromptType,
  retries = 3,
  initialDelayMs = 1500
): Promise<GenerateContentResult> {
  return aiRequestQueue.add(async () => {
    let delay = initialDelayMs;
    for (let i = 0; i < retries; i++) {
      try {
        const result = await model.generateContent(prompt);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const isRateLimit = /rate|quota|429/i.test(msg);
        const isTransient = /fetch|network|ECONN|500|503/i.test(msg);

        if ((isRateLimit || isTransient) && i < retries - 1) {
          // Add random jitter to prevent synchronized retry storms
          const jitter = Math.random() * 1000;
          const sleepTime = delay + jitter;
          console.warn(
            `Gemini API call failed: ${msg}. Retrying in ${Math.round(sleepTime)}ms... (Attempt ${i + 1}/${retries})`
          );
          await new Promise((resolve) => setTimeout(resolve, sleepTime));
          delay *= 2; // exponential backoff
          continue;
        }
        throw err;
      }
    }
    throw new Error("Retry logic error: should never reach here.");
  });
}

/**
 * Strip markdown code fences and leading/trailing prose that models sometimes add
 * despite instructions. Returns the substring that looks like a JSON object.
 */
function extractJson(raw: string): string {
  let text = raw.trim();

  // Strip ```json ... ``` or ``` ... ``` fences
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  // Find the outermost { ... }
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
  schema: ZodTypeAny; // accepts any Zod schema
}

/**
 * Core runner. Calls Gemini in JSON mode, validates against the Zod schema,
 * and retries once on failure with a corrective prompt.
 */
export async function runStructured<T>({
  system,
  user,
  schema,
}: RunOptions): Promise<T> {
  const keys = getKeys();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < Math.max(keys.length, 1); attempt++) {
    try {
      const client = getClient(attempt > 0);

      const call = async (instructionUser: string) => {
        const model = client.getGenerativeModel({
          model: MODEL,
          systemInstruction: system,
          generationConfig: {
            temperature: 0.4,
            topP: 0.9,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
        });
        const result = await generateContentWithRetry(model, instructionUser);
        const text = result.response.text();
        if (!text || text.trim().length === 0) {
          throw new AIError("The model returned an empty response.", "empty");
        }
        return text;
      };

      // First attempt
      let raw = "";
      try {
        raw = await call(user);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/rate|quota|429/i.test(msg)) {
          // If we have more keys to try, rotate and retry immediately!
          if (attempt < keys.length - 1) {
            console.warn(`Gemini API Key index ${activeKeyIndex} hit rate limit. Rotating client...`);
            continue;
          }
          throw new AIError("AI rate limit hit. Please try again shortly.", "rate_limit");
        }
        if (/fetch|network|ECONN/i.test(msg)) {
          throw new AIError("Network error contacting the AI service.", "network");
        }
        throw new AIError(`AI request failed: ${msg}`, "unknown");
      }

      // Parse + validate
      try {
        const json = JSON.parse(extractJson(raw));
        return schema.parse(json) as T;
      } catch (err) {
        // Retry once with a corrective instruction
        const reason =
          err instanceof z.ZodError
            ? `Schema validation failed: ${err.errors
                .slice(0, 4)
                .map((e) => `${e.path.join(".")}: ${e.message}`)
                .join("; ")}`
            : `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`;

        try {
          const corrective = `${user}\n\nYour previous response was invalid (${reason}). Output ONLY a valid JSON object matching the exact schema, no extra text.`;
          const retryRaw = await call(corrective);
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
          throw new AIError(
            `AI output could not be parsed after retry: ${
              retryErr instanceof Error ? retryErr.message : String(retryErr)
            }`,
            "invalid_json"
          );
        }
      }
    } catch (loopErr) {
      lastError = loopErr as Error;
      if (loopErr instanceof AIError && loopErr.code === "rate_limit" && attempt < keys.length - 1) {
        continue;
      }
      throw loopErr;
    }
  }

  throw lastError || new Error("AI request failed after key rotation attempts.");
}

/**
 * Fallback OCR using Gemini Multimodal capability to extract text from scanned PDFs.
 */
export async function extractPdfTextWithGemini(buffer: Buffer): Promise<string> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: MODEL });
  const result = await generateContentWithRetry(model, [
    {
      inlineData: {
        data: buffer.toString("base64"),
        mimeType: "application/pdf",
      },
    },
    "Perform optical character recognition (OCR) and extract all text from this resume PDF. Maintain the structural layout and return only the extracted text.",
  ]);
  const text = result.response.text();
  if (!text || text.trim().length < 30) {
    throw new Error("We couldn't extract any readable text from the scanned PDF.");
  }
  return text;
}
 
/**
 * Transcribe audio verbal recording using Gemini Multimodal capabilities.
 */
export async function transcribeAudioWithGemini(buffer: Buffer, mimeType: string): Promise<string> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: MODEL });
  const cleanMime = mimeType.split(";")[0].trim();
  const result = await generateContentWithRetry(model, [
    {
      inlineData: {
        data: buffer.toString("base64"),
        mimeType: cleanMime,
      },
    },
    "Transcribe the spoken audio in this verbal interview response. Return ONLY the literal transcript without any additional introduction, commentary, or formatting.",
  ]);
  const text = result.response.text();
  if (!text || text.trim().length === 0) {
    throw new Error("We couldn't extract any readable text from the audio recording.");
  }
  return text.trim();
}

export async function runSpeechAnalysis(question: string, transcript: string): Promise<SpeechAnalysisParsed> {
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
    .replace(/\u00a0/g, " ")  // Replace non-breaking spaces
    .replace(/\u200b/g, "")   // Remove zero-width spaces
    .replace(/\r\n/g, "\n");  // Normalize line endings
}

export async function runCodingOcrSolve(imageBase64: string): Promise<CodingOcrSolverParsed> {
  const keys = getKeys();
  let lastError: Error | null = null;
  const { system, user } = codingOcrPrompt();

  for (let attempt = 0; attempt < Math.max(keys.length, 1); attempt++) {
    try {
      const client = getClient(attempt > 0);

      const call = async (instructionUser: string) => {
        const model = client.getGenerativeModel({
          model: MODEL,
          systemInstruction: system,
          generationConfig: {
            temperature: 0.4,
            topP: 0.9,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
        });

        const result = await generateContentWithRetry(model, [
          {
            inlineData: {
              data: imageBase64,
              mimeType: "image/png",
            },
          },
          instructionUser,
        ]);
        const text = result.response.text();
        if (!text || text.trim().length === 0) {
          throw new AIError("The model returned an empty response.", "empty");
        }
        return text;
      };

      // First attempt
      let raw = "";
      try {
        raw = await call(user);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/rate|quota|429/i.test(msg)) {
          if (attempt < keys.length - 1) {
            console.warn(`Gemini API Key index ${activeKeyIndex} hit rate limit. Rotating client...`);
            continue;
          }
          throw new AIError("AI rate limit hit. Please try again shortly.", "rate_limit");
        }
        if (/fetch|network|ECONN/i.test(msg)) {
          throw new AIError("Network error contacting the AI service.", "network");
        }
        throw new AIError(`AI request failed: ${msg}`, "unknown");
      }

      // Parse + validate
      try {
        const json = JSON.parse(extractJson(raw));
        const parsed = CodingOcrSolverSchema.parse(json);
        parsed.codeSolutions = parsed.codeSolutions.map((sol) => ({
          ...sol,
          code: sanitizeCode(sol.code),
        }));
        return parsed;
      } catch (err) {
        // Retry once with a corrective instruction
        const reason =
          err instanceof z.ZodError
            ? `Schema validation failed: ${err.errors
                .slice(0, 4)
                .map((e) => `${e.path.join(".")}: ${e.message}`)
                .join("; ")}`
            : `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`;

        try {
          const corrective = `${user}\n\nYour previous response was invalid (${reason}). Output ONLY a valid JSON object matching the exact schema, no extra text.`;
          const retryRaw = await call(corrective);
          const retryJson = JSON.parse(extractJson(retryRaw));
          const parsed = CodingOcrSolverSchema.parse(retryJson);
          parsed.codeSolutions = parsed.codeSolutions.map((sol) => ({
            ...sol,
            code: sanitizeCode(sol.code),
          }));
          return parsed;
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
          throw new AIError(
            `AI output could not be parsed after retry: ${
              retryErr instanceof Error ? retryErr.message : String(retryErr)
            }`,
            "invalid_json"
          );
        }
      }
    } catch (loopErr) {
      lastError = loopErr as Error;
      if (loopErr instanceof AIError && loopErr.code === "rate_limit" && attempt < keys.length - 1) {
        continue;
      }
      throw loopErr;
    }
  }

  throw lastError || new Error("AI request failed after key rotation attempts.");
}

export async function runSystemDesignSimulation(topologyJson: string, loadQps: number): Promise<SystemDesignSimulationParsed> {
  const { system, user } = systemDesignSimulationPrompt(topologyJson, loadQps);
  return runStructured<SystemDesignSimulationParsed>({
    type: "interview_prep",
    system,
    user,
    schema: SystemDesignSimulationSchema,
  });
}

export async function runCVQuestResumeQuestions(resumeText: string): Promise<CVQuestResumeQuestionsParsed> {
  const { system, user } = cvQuestResumePrompt(resumeText);
  return runStructured<CVQuestResumeQuestionsParsed>({
    type: "interview_prep",
    system,
    user,
    schema: CVQuestResumeQuestionsSchema,
  });
}

