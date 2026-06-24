"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { aiToolRunner } from "@/lib/ai/tools";
import { canUseTool, recordUsage } from "@/lib/usage";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { AIError } from "@/lib/ai/gemini";
import { hashInput } from "@/lib/utils";
import type { AnalysisType, AnalysisResult, Resume } from "@/types";
import type { Json } from "@/types/database";


// ============================================================================
// Generic AI analysis server action. Every tool page (job match, cover letter,
// interview prep, linkedin, resume tailoring) goes through this single action.
// ============================================================================

export async function runAnalysis(args: {
  type: AnalysisType;
  resumeId?: string;
  jobDescription?: string;
  profileText?: string;
}): Promise<
  | { success: true; analysisId: string; result: AnalysisResult }
  | { success: false; error: string }
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  // Check usage
  const usage = await canUseTool(args.type);
  if (!usage.allowed) {
    return {
      success: false,
      error: usage.reason || "Free limit reached. Upgrade for unlimited.",
    };
  }

  // Build inputs for AI
  let resumeText = "";
  if (args.resumeId) {
    const { data: resume } = await supabase
      .from("resumes")
      .select("raw_text")
      .eq("id", args.resumeId)
      .eq("user_id", user.id)
      .single();
    resumeText = (resume as { raw_text: string | null } | null)?.raw_text || "";
  }

  // Run AI
  try {
    const result = await aiToolRunner[args.type]({
      resumeText,
      jobDescription: args.jobDescription,
      profileText: args.profileText,
    });

    // Build input hash for deduping
    const parts: string[] = [args.type];
    if (resumeText) parts.push(resumeText);
    if (args.jobDescription) parts.push(args.jobDescription);
    if (args.profileText) parts.push(args.profileText);
    const inputHash = await hashInput(...parts);

    // Persist
    const { data: analysis, error } = await supabase
      .from("analyses")
      .insert({
        user_id: user.id,
        resume_id: args.resumeId || null,
        type: args.type,
        input_hash: inputHash,
        result: result as unknown as Json,
        job_description: args.jobDescription || null,
      })
      .select("id")
      .single();

    if (error || !analysis) {
      return { success: false, error: "Failed to save result." };
    }

    // Record usage
    await recordUsage(args.type);
    await track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: user.id,
      properties: { tool: args.type },
    });

    return { success: true, analysisId: analysis.id, result };
  } catch (err) {
    const msg =
      err instanceof AIError ? err.message : "Analysis failed. Please try again.";
    await track({
      event: AnalyticsEvents.ANALYSIS_FAILED,
      userId: user.id,
      properties: { tool: args.type, error: msg },
    });
    return { success: false, error: msg };
  }
}

/**
 * Get a user's resumes (for the resume selector dropdown in tool pages).
 */
export async function getUserResumes(): Promise<Pick<Resume, "id" | "file_name" | "created_at">[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("resumes")
    .select("id, file_name, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return (data as Pick<Resume, "id" | "file_name" | "created_at">[]) || [];
}
