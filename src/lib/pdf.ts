import "server-only";

// ============================================================================
// PDF text extraction. Uses pdf-parse (no native deps, works on Vercel).
// Falls back gracefully — a resume we can't read yields a clear error.
// ============================================================================

import { extractPdfTextWithGemini } from "@/lib/ai/gemini";

/**
 * Fallback to OCR.space free API for serverless-safe OCR of scanned PDFs.
 * Free plan supports up to 3 pages per document and is extremely fast.
 */
async function extractTextWithOcrSpace(buffer: Buffer): Promise<string> {
  const apiKey = process.env.OCR_SPACE_API_KEY || "helloworld";
  const body = new FormData();
  body.append("apikey", apiKey);
  body.append("isOverlayRequired", "false");
  body.append("language", "eng");
  
  const blob = new Blob([new Uint8Array(buffer)], { type: "application/pdf" });
  body.append("file", blob, "resume.pdf");

  console.log(`[OCR.space] Sending scanned PDF for OCR using key: ${apiKey.slice(0, 4)}...`);
  
  const res = await fetch("https://api.ocr.space/parse/image", {
    method: "POST",
    body: body,
  });

  if (!res.ok) {
    throw new Error(`OCR.space API returned status ${res.status}`);
  }

  const json = await res.json();
  
  if (json.OCRExitCode !== 1 && json.OCRExitCode !== 2) {
    const errorMsg = Array.isArray(json.ErrorMessage) ? json.ErrorMessage[0] : json.ErrorMessage;
    throw new Error(errorMsg || "Parsing failed");
  }

  interface OCRSpaceParsedResult {
    ParsedText?: string;
  }

  const results = (json.ParsedResults as OCRSpaceParsedResult[]) || [];
  const text = results.map((r) => r.ParsedText || "").join("\n").trim();
  
  if (!text || text.length < 30) {
    throw new Error("No readable text returned from OCR.space");
  }
  
  return text;
}

export async function extractPdfText(buffer: Buffer): Promise<string> {
  let text = "";
  try {
    // Dynamic import to keep the dependency out of client bundles.
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(buffer);
    text = (data.text || "").trim();
  } catch (err) {
    console.warn("pdf-parse failed, falling back to OCR space:", err);
  }

  // If text layer was successfully extracted, use it
  if (text && text.length >= 30) {
    return text;
  }

  // Fallback 1: OCR.space free API
  try {
    console.log("PDF text layer empty/invalid. Triggering OCR.space fallback...");
    const ocrText = await extractTextWithOcrSpace(buffer);
    console.log("OCR.space successfully extracted text layer!");
    return ocrText;
  } catch (ocrErr) {
    console.warn("OCR.space failed, falling back to Gemini OCR:", ocrErr);
  }

  // Fallback 2: Gemini multimodal OCR
  try {
    console.log("Triggering Gemini OCR fallback...");
    const ocrText = await extractPdfTextWithGemini(buffer);
    return ocrText;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/rate|quota|429/i.test(msg)) {
      throw new Error(
        "AI OCR rate limit exceeded. Since this PDF has no readable text layer (it may be a scanned image), reading it requires AI OCR which is currently rate-limited on the free tier. Please copy-paste your resume text manually using the 'Paste text' tab below, or try again in a minute."
      );
    }
    throw new Error(
      `Could not read any text from this PDF (tried local parsing and AI OCR). Please verify the file is not corrupted. (${msg})`
    );
  }
}

/**
 * Rough sanity check that extracted text looks like a resume.
 */
export function looksLikeResume(text: string): boolean {
  const lower = text.toLowerCase();
  const signals = [
    "experience",
    "education",
    "skills",
    "university",
    "bachelor",
    "master",
    "intern",
    "engineer",
    "developer",
    "work",
    "project",
    "@", // email
  ];
  const hits = signals.filter((s) => lower.includes(s)).length;
  return hits >= 2;
}
