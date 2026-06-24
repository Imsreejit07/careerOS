import "server-only";

// ============================================================================
// PDF text extraction. Uses pdf-parse (no native deps, works on Vercel).
// Falls back gracefully — a resume we can't read yields a clear error.
// ============================================================================

export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    // Dynamic import to keep the dependency out of client bundles.
    const pdfParse = (await import("pdf-parse")).default;
    const data = await pdfParse(buffer);
    const text = (data.text || "").trim();
    if (!text || text.length < 30) {
      throw new Error(
        "We couldn't read any text from this PDF. It may be a scanned image — try uploading a text-based PDF."
      );
    }
    return text;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("scanned")) throw err;
    throw new Error(
      `Could not process this PDF. Make sure it's a valid, text-based resume. (${msg})`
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
