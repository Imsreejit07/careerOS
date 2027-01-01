"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { aiToolRunner } from "@/lib/ai/tools";
import { runJobMatchAnalysis, parseResumeProfile } from "@/lib/matcher";
import { canUseTool, recordUsage } from "@/lib/usage";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { hashInput } from "@/lib/utils";
import type { AnalysisType, AnalysisResult, Resume, ParsedProfileResult } from "@/types";
import type { Json } from "@/types/database";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

/**
 * Parses resume metadata for the job-match profile sidebar (pure TS, Vercel-safe).
 */
export async function parseResumeWithNlp(resumeId: string): Promise<ParsedProfileResult | null> {
  const { userId } = await auth();
  if (!userId) return null;
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const { data: resume } = await supabase
    .from("resumes")
    .select("raw_text")
    .eq("id", resumeId)
    .eq("user_id", derivedUuid)
    .single();

  if (!resume?.raw_text) return null;

  return parseResumeProfile(resume.raw_text);
}

// ============================================================================
// Generic AI analysis server action. Every tool page (job match, cover letter,
// interview prep, linkedin, resume tailoring) goes through this single action.
// ============================================================================

export async function runAnalysis(args: {
  type: AnalysisType;
  resumeId?: string;
  jobDescription?: string;
  profileText?: string;
  customResumeText?: string;
}): Promise<
  | { success: true; analysisId: string; result: AnalysisResult }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const [usage, resumeRes] = await Promise.all([
    canUseTool(args.type, derivedUuid),
    !args.customResumeText && args.resumeId
      ? supabase
          .from("resumes")
          .select("raw_text")
          .eq("id", args.resumeId)
          .eq("user_id", derivedUuid)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  if (!usage.allowed) {
    return {
      success: false,
      error: usage.reason || "Free limit reached. Upgrade for unlimited.",
    };
  }

  const resumeText =
    args.customResumeText ||
    (resumeRes.data as { raw_text: string | null } | null)?.raw_text ||
    "";

  const parts: string[] = [args.type];
  if (resumeText) parts.push(resumeText);
  if (args.jobDescription) parts.push(args.jobDescription);
  if (args.profileText) parts.push(args.profileText);
  const inputHash = await hashInput(...parts);

  // DB-level Caching check to prevent 429 API rate limits on identical inputs
  try {
    const { data: cachedAnalysis } = await supabase
      .from("analyses")
      .select("id, result")
      .eq("user_id", derivedUuid)
      .eq("type", args.type)
      .eq("input_hash", inputHash)
      .maybeSingle();

    if (cachedAnalysis) {
      await recordUsage(args.type, derivedUuid);
      track({
        event: AnalyticsEvents.ANALYSIS_RUN,
        userId: derivedUuid,
        properties: { tool: args.type, cached: true },
      });
      return {
        success: true,
        analysisId: cachedAnalysis.id,
        result: cachedAnalysis.result as unknown as AnalysisResult,
      };
    }
  } catch (cacheErr) {
    console.warn("Failed to retrieve cached analysis, falling back to fresh generation:", cacheErr);
  }

  try {
    let result: AnalysisResult;

    if (args.type === "job_match") {
      result = runJobMatchAnalysis(resumeText, args.jobDescription || "");
    } else {
      result = await aiToolRunner[args.type]({
        resumeText,
        jobDescription: args.jobDescription,
        profileText: args.profileText,
      });
    }

    const { data: analysis, error } = await supabase
      .from("analyses")
      .insert({
        user_id: derivedUuid,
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

    await recordUsage(args.type, derivedUuid);
    track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: args.type, cached: false },
    });

    return { success: true, analysisId: analysis.id, result };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Analysis failed. Please try again.";
    return { success: false, error: msg };
  }
}

export async function getUserResumes(): Promise<Pick<Resume, "id" | "file_name" | "created_at">[]> {
  const { userId } = await auth();
  if (!userId) return [];
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const { data } = await supabase
    .from("resumes")
    .select("id, file_name, created_at")
    .eq("user_id", derivedUuid)
    .order("created_at", { ascending: false });
  return (data as Pick<Resume, "id" | "file_name" | "created_at">[]) || [];
}

export async function getToolUsage(tool: AnalysisType) {
  return await canUseTool(tool);
}
