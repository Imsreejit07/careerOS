"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  runSpeechAnalysis,
  runCodingOcrSolve,
  runSystemDesignSimulation,
  runCVQuestResumeQuestions,
  transcribeAudioWithGemini,
} from "@/lib/ai/gemini";
import { canUseTool, recordUsage } from "@/lib/usage";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { AIError } from "@/lib/ai/gemini";
import type { Json } from "@/types/database";
import type {
  SpeechAnalysisParsed,
  CodingOcrSolverParsed,
  SystemDesignSimulationParsed,
  CVQuestResumeQuestionsParsed,
} from "@/lib/ai/schemas";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

export async function evaluateSpeechAction(
  question: string,
  transcript: string
): Promise<
  | { success: true; result: SpeechAnalysisParsed }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const usage = await canUseTool("interview_prep");
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Usage limit reached." };
  }

  try {
    const result = await runSpeechAnalysis(question, transcript);

    await supabase.from("analyses").insert({
      user_id: derivedUuid,
      type: "interview_prep",
      result: result as unknown as Json,
      job_description: `Voice Mock Practice: ${question}`,
    });

    await recordUsage("interview_prep");
    await track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: "interview_prep", mode: "speech_eval" },
    });

    return { success: true, result };
  } catch (err) {
    const msg = err instanceof AIError ? err.message : "Failed to analyze speech. Please try again.";
    return { success: false, error: msg };
  }
}

export async function solveCodingImageAction(
  imageBase64: string
): Promise<
  | { success: true; result: CodingOcrSolverParsed }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const usage = await canUseTool("interview_prep");
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Usage limit reached." };
  }

  try {
    // Strip headers from base64 if present
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const result = await runCodingOcrSolve(cleanBase64);

    await supabase.from("analyses").insert({
      user_id: derivedUuid,
      type: "interview_prep",
      result: result as unknown as Json,
      job_description: `Coding OCR Solver: ${result.title}`,
    });

    await recordUsage("interview_prep");
    await track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: "interview_prep", mode: "coding_ocr" },
    });

    return { success: true, result };
  } catch (err) {
    const msg = err instanceof AIError ? err.message : "Failed to solve coding challenge. Please try again.";
    return { success: false, error: msg };
  }
}

export async function simulateSystemDesignAction(
  topologyJson: string,
  loadQps: number
): Promise<
  | { success: true; result: SystemDesignSimulationParsed }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const usage = await canUseTool("interview_prep");
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Usage limit reached." };
  }

  try {
    const result = await runSystemDesignSimulation(topologyJson, loadQps);

    await supabase.from("analyses").insert({
      user_id: derivedUuid,
      type: "interview_prep",
      result: result as unknown as Json,
      job_description: `System Design Simulator: ${loadQps} QPS`,
    });

    await recordUsage("interview_prep");
    await track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: "interview_prep", mode: "system_design" },
    });

    return { success: true, result };
  } catch (err) {
    const msg = err instanceof AIError ? err.message : "Failed to simulate system design. Please try again.";
    return { success: false, error: msg };
  }
}

export async function generateResumeQuestionsAction(
  resumeId: string
): Promise<
  | { success: true; result: CVQuestResumeQuestionsParsed }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  const usage = await canUseTool("interview_prep");
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Usage limit reached." };
  }

  // Get resume text
  const { data: resume, error: fetchError } = await supabase
    .from("resumes")
    .select("raw_text")
    .eq("id", resumeId)
    .eq("user_id", derivedUuid)
    .single();

  if (fetchError || !resume?.raw_text) {
    return { success: false, error: "Resume not found." };
  }

  try {
    const result = await runCVQuestResumeQuestions(resume.raw_text);

    await supabase.from("analyses").insert({
      user_id: derivedUuid,
      resume_id: resumeId,
      type: "interview_prep",
      result: result as unknown as Json,
      job_description: `Resume Technical Question Generator (CVQuest)`,
    });

    await recordUsage("interview_prep");
    await track({
      event: AnalyticsEvents.ANALYSIS_RUN,
      userId: derivedUuid,
      properties: { tool: "interview_prep", mode: "cv_quest" },
    });

    return { success: true, result };
  } catch (err) {
    const msg = err instanceof AIError ? err.message : "Failed to generate resume questions. Please try again.";
    return { success: false, error: msg };
  }
}

export async function transcribeAudioAction(
  audioBase64: string,
  mimeType: string
): Promise<
  | { success: true; text: string }
  | { success: false; error: string }
> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };

  try {
    const cleanBase64 = audioBase64.includes(",") ? audioBase64.split(",")[1] : audioBase64;
    const cleanMime = mimeType.split(";")[0].trim();
    const buffer = Buffer.from(cleanBase64, "base64");
    const text = await transcribeAudioWithGemini(buffer, cleanMime);
    return { success: true, text };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to transcribe audio.";
    return { success: false, error: msg };
  }
}
