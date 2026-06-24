import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import type { ZodTypeAny } from "zod";
import type { AnalysisType } from "@/types";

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

let _client: GoogleGenerativeAI | null = null;

function getClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AIError("GEMINI_API_KEY is not set.", "no_api_key");
  if (!_client) _client = new GoogleGenerativeAI(key);
  return _client;
}

const MODEL = "gemini-1.5-flash"; // free-tier capable, fast, structured-output friendly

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

interface RunOptions<T> {
  type: AnalysisType;
  system: string;
  user: string;
  schema: ZodTypeAny; // accepts any Zod schema, returns T
}

/**
 * Core runner. Calls Gemini in JSON mode, validates against the Zod schema,
 * and retries once on failure with a corrective prompt.
 */
export async function runStructured<T>({
  system,
  user,
  schema,
}: RunOptions<T>): Promise<T> {
  const client = getClient();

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
    const result = await model.generateContent(instructionUser);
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
}
