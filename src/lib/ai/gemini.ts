import { GoogleGenAI, type ContentListUnion, type GenerateContentResponse } from "@google/genai";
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
// Gemini client wrapper (@google/genai).
// Responsibilities:
//   - Single shared client instance with optional key rotation.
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

function getClient(rotate = false): GoogleGenAI {
  const keys = getKeys();
  if (keys.length === 0) {
    throw new AIError("GEMINI_API_KEY is not set.", "no_api_key");
  }
  if (rotate) {
    activeKeyIndex = (activeKeyIndex + 1) % keys.length;
    console.log(`Rotating to Gemini API Key index ${activeKeyIndex}...`);
  }
  const key = keys[activeKeyIndex];
  return new GoogleGenAI({ apiKey: key });
}

// Use a fast Gemini model with direct concurrent execution (no global serialized sleep queue).
// Rate limits are handled per-request with exponential backoff + jitter + key rotation.
const MODEL = "gemini-2.5-flash";

interface GenerateOptions {
  contents: ContentListUnion;
  systemInstruction?: string;
  responseMimeType?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
}

/**
 * Calls Gemini concurrently with exponential backoff + jitter only when a 429 or transient error occurs.
 */
async function generateContentWithRetry(
  client: GoogleGenAI,
  options: GenerateOptions,
  retries = 3,
  initialDelayMs = 600
): Promise<GenerateContentResponse> {
  let delay = initialDelayMs;
  for (let i = 0; i < retries; i++) {
    try {
      return await client.models.generateContent({
        model: MODEL,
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
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = /rate|quota|429/i.test(msg);
      const isTransient = /fetch|network|ECONN|500|503/i.test(msg);

      if ((isRateLimit || isTransient) && i < retries - 1) {
        const jitter = Math.random() * 400;
        await new Promise((resolve) => setTimeout(resolve, delay + jitter));
        delay *= 2;
        continue;
      }
      throw err;
    }
  }
  throw new Error("Retry logic error: should never reach here.");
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
        const result = await generateContentWithRetry(client, {
          contents: instructionUser,
          systemInstruction: system,
          temperature: 0.4,
          topP: 0.9,
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
        });
        const text = result.text ?? "";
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
  const result = await generateContentWithRetry(client, {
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
  });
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
  const client = getClient();
  const cleanMime = mimeType.split(";")[0].trim();
  const result = await generateContentWithRetry(client, {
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
  });
  const text = result.text ?? "";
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
    .replace(/\u00a0/g, " ")
    .replace(/\u200b/g, "")
    .replace(/\r\n/g, "\n");
}

export async function runCodingOcrSolve(imageBase64: string): Promise<CodingOcrSolverParsed> {
  const keys = getKeys();
  let lastError: Error | null = null;
  const { system, user } = codingOcrPrompt();

  for (let attempt = 0; attempt < Math.max(keys.length, 1); attempt++) {
    try {
      const client = getClient(attempt > 0);

      const call = async (instructionUser: string) => {
        const result = await generateContentWithRetry(client, {
          contents: [
            {
              inlineData: {
                data: imageBase64,
                mimeType: "image/png",
              },
            },
            {
              text: instructionUser,
            },
          ],
          systemInstruction: system,
          temperature: 0.4,
          topP: 0.9,
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
        });
        const text = result.text ?? "";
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
