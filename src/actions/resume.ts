"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { extractPdfText, looksLikeResume } from "@/lib/pdf";
import { runResumeAnalysis } from "@/lib/ai/tools";
import { canUseTool, recordUsage } from "@/lib/usage";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { AIError } from "@/lib/ai/gemini";
import { MAX_RESUME_SIZE, ACCEPTED_RESUME_TYPES } from "@/lib/constants";
import { hashInput } from "@/lib/utils";
import type { ResumeAnalysisResult, Resume } from "@/types";
import type { Database, Json } from "@/types/database";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

// ============================================================================
// Resume server actions: upload, analyze, list, delete.
// ============================================================================

/**
 * Upload a resume PDF → Supabase Storage → extract text → save to resumes table.
 */
export async function uploadResume(formData: FormData): Promise<
  | { success: true; resumeId: string }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const file = formData.get("file") as File | null;
  if (!file) return { success: false, error: "No file provided." };

  if (!ACCEPTED_RESUME_TYPES.includes(file.type)) {
    return { success: false, error: "Only PDF files are accepted." };
  }
  if (file.size > MAX_RESUME_SIZE) {
    return { success: false, error: "File too large. Max 5 MB." };
  }

  // Read + extract text
  const buffer = Buffer.from(await file.arrayBuffer());
  let rawText: string;
  try {
    rawText = await extractPdfText(buffer);
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Could not read PDF.",
    };
  }

  if (!looksLikeResume(rawText)) {
    return {
      success: false,
      error:
        "This doesn't look like a resume. Please upload a resume in PDF format.",
    };
  }

  // Upload to Supabase Storage
  const storagePath = `${derivedUuid}/${Date.now()}-${file.name}`;
  const { error: uploadError } = await supabase.storage
    .from("resumes")
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });
  if (uploadError) {
    return { success: false, error: "Upload failed. Please try again." };
  }

  // Save to resumes table
  const { data: resume, error } = await supabase
    .from("resumes")
    .insert({
      user_id: derivedUuid,
      storage_path: storagePath,
      file_name: file.name,
      raw_text: rawText,
      file_size: file.size,
    })
    .select("id")
    .single();

  if (error || !resume) {
    return { success: false, error: "Failed to save resume." };
  }

  await track({
    event: AnalyticsEvents.RESUME_UPLOADED,
    userId: derivedUuid,
    properties: { file_name: file.name, file_size: file.size },
  });

  return { success: true, resumeId: resume.id };
}

/**
 * Run resume analysis AI on a saved resume.
 */
export async function analyzeResume(resumeId: string): Promise<
  | { success: true; analysisId: string; result: ResumeAnalysisResult }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  // Run usage check and resume text fetch in parallel (1 round-trip instead of 2)
  const [usage, { data: resume, error }] = await Promise.all([
    canUseTool("resume_analysis", derivedUuid),
    supabase
      .from("resumes")
      .select("raw_text, id")
      .eq("id", resumeId)
      .eq("user_id", derivedUuid)
      .maybeSingle(),
  ]);

  if (!usage.allowed) {
    return {
      success: false,
      error: usage.reason || "Free limit reached. Upgrade for unlimited.",
    };
  }

  if (error || !resume?.raw_text) {
    return { success: false, error: "Resume not found." };
  }

  // Run AI (with DB-level SHA-256 cache check first to save free-tier quota)
  try {
    const inputHash = await hashInput(resume.raw_text);
    const { data: cached } = await supabase
      .from("analyses")
      .select("id, result")
      .eq("user_id", derivedUuid)
      .eq("type", "resume_analysis")
      .eq("input_hash", inputHash)
      .maybeSingle();

    if (cached) {
      track({
        event: AnalyticsEvents.ANALYSIS_RUN,
        userId: derivedUuid,
        properties: { tool: "resume_analysis", cached: true },
      });
      return {
        success: true,
        analysisId: cached.id,
        result: cached.result as unknown as ResumeAnalysisResult,
      };
    }

    const result = await runResumeAnalysis(resume.raw_text);

    // Persist
    const { data: analysis, error: insertError } = await supabase
      .from("analyses")
      .insert({
        user_id: derivedUuid,
        resume_id: resumeId,
        type: "resume_analysis" as const,
        input_hash: inputHash,
        result: result as unknown as Json,
      } as unknown as Database["public"]["Tables"]["analyses"]["Insert"])
      .select("id")
      .single();

    if (insertError || !analysis) {
      return { success: false, error: "Failed to save analysis." };
    }

    await recordUsage("resume_analysis", derivedUuid);
    track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: "resume_analysis", atsScore: result.atsScore },
    });

    return { success: true, analysisId: analysis.id, result };
  } catch (err) {
    const msg =
      err instanceof AIError ? err.message : "Analysis failed. Please try again.";
    track({
      event: AnalyticsEvents.ANALYSIS_FAILED,
      userId: derivedUuid,
      properties: { tool: "resume_analysis", error: msg },
    });
    return { success: false, error: msg };
  }
}

/**
 * Get a single analysis by ID (for the result page).
 */
export async function getAnalysis(analysisId: string) {
  const { userId } = await auth();
  if (!userId) return null;
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const { data } = await supabase
    .from("analyses")
    .select("id, user_id, resume_id, type, result, job_description, created_at")
    .eq("id", analysisId)
    .eq("user_id", derivedUuid)
    .maybeSingle();

  return data;
}

/**
 * List user's resumes (bounded to latest 50).
 */
export async function listResumes(): Promise<Resume[]> {
  const { userId } = await auth();
  if (!userId) return [];
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const { data } = await supabase
    .from("resumes")
    .select("id, user_id, storage_path, file_name, raw_text, file_size, created_at")
    .eq("user_id", derivedUuid)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data as Resume[]) || [];
}

/**
 * Delete a resume and its storage file.
 */
export async function deleteResume(resumeId: string): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const { data: resume } = await supabase
    .from("resumes")
    .select("storage_path")
    .eq("id", resumeId)
    .eq("user_id", derivedUuid)
    .single();

  if (!resume) return false;

  await supabase.storage.from("resumes").remove([resume.storage_path]);
  await supabase.from("resumes").delete().eq("id", resumeId);
  return true;
}

/**
 * Save a copy-pasted resume to the database.
 */
export async function savePastedResume(
  text: string,
  fileName = "Pasted Resume.txt"
): Promise<{ success: true; resumeId: string } | { success: false; error: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  if (!text || text.trim().length < 50) {
    return { success: false, error: "Text too short. Please paste a complete resume." };
  }

  // Use a pseudo path for the manual resume since it's not stored in supabase storage buckets
  const storagePath = `manual/${derivedUuid}/${Date.now()}-pasted.txt`;
  
  const { data: resume, error } = await supabase
    .from("resumes")
    .insert({
      user_id: derivedUuid,
      storage_path: storagePath,
      file_name: fileName,
      raw_text: text,
      file_size: Buffer.byteLength(text),
    })
    .select("id")
    .single();

  if (error || !resume) {
    return { success: false, error: "Failed to save manual resume." };
  }

  await track({
    event: AnalyticsEvents.RESUME_UPLOADED,
    userId: derivedUuid,
    properties: { file_name: fileName, is_pasted: true },
  });

  return { success: true, resumeId: resume.id };
}
