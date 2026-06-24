import { runStructured } from "./gemini";
import { promptFor } from "./prompts";
import {
  ResumeAnalysisSchema,
  JobMatchSchema,
  ResumeTailoringSchema,
  CoverLetterSchema,
  InterviewPrepSchema,
  LinkedInSchema,
} from "./schemas";
import type {
  AnalysisType,
  ResumeAnalysisResult,
  JobMatchResult,
  ResumeTailoringResult,
  CoverLetterResult,
  InterviewPrepResult,
  LinkedInResult,
  AnalysisResult,
} from "@/types";

// ============================================================================
// High-level AI tool functions. Each:
//   - Builds the prompt via prompts.ts
//   - Calls Gemini with the matching Zod schema
//   - Returns a fully-typed, validated result
// Server actions wrap these with auth + usage + persistence.
// ============================================================================

export async function runResumeAnalysis(
  resumeText: string
): Promise<ResumeAnalysisResult> {
  const { system, user } = promptFor("resume_analysis", { resumeText });
  return runStructured<ResumeAnalysisResult>({
    type: "resume_analysis",
    system,
    user,
    schema: ResumeAnalysisSchema,
  });
}

export async function runJobMatch(
  resumeText: string,
  jobDescription: string
): Promise<JobMatchResult> {
  const { system, user } = promptFor("job_match", { resumeText, jobDescription });
  return runStructured<JobMatchResult>({
    type: "job_match",
    system,
    user,
    schema: JobMatchSchema,
  });
}

export async function runResumeTailoring(
  resumeText: string,
  jobDescription: string
): Promise<ResumeTailoringResult> {
  const { system, user } = promptFor("resume_tailoring", {
    resumeText,
    jobDescription,
  });
  return runStructured<ResumeTailoringResult>({
    type: "resume_tailoring",
    system,
    user,
    schema: ResumeTailoringSchema,
  });
}

export async function runCoverLetter(
  resumeText: string,
  jobDescription: string
): Promise<CoverLetterResult> {
  const { system, user } = promptFor("cover_letter", {
    resumeText,
    jobDescription,
  });
  return runStructured<CoverLetterResult>({
    type: "cover_letter",
    system,
    user,
    schema: CoverLetterSchema,
  });
}

export async function runInterviewPrep(
  jobDescription: string,
  resumeText?: string
): Promise<InterviewPrepResult> {
  const { system, user } = promptFor("interview_prep", {
    jobDescription,
    resumeText,
  });
  return runStructured<InterviewPrepResult>({
    type: "interview_prep",
    system,
    user,
    schema: InterviewPrepSchema,
  });
}

export async function runLinkedInOptimizer(
  profileText: string
): Promise<LinkedInResult> {
  const { system, user } = promptFor("linkedin", { profileText });
  return runStructured<LinkedInResult>({
    type: "linkedin",
    system,
    user,
    schema: LinkedInSchema,
  });
}

export const aiToolRunner: Record<
  AnalysisType,
  (args: { resumeText?: string; jobDescription?: string; profileText?: string }) => Promise<AnalysisResult>
> = {
  resume_analysis: (a) => runResumeAnalysis(a.resumeText || ""),
  job_match: (a) => runJobMatch(a.resumeText || "", a.jobDescription || ""),
  resume_tailoring: (a) =>
    runResumeTailoring(a.resumeText || "", a.jobDescription || ""),
  cover_letter: (a) =>
    runCoverLetter(a.resumeText || "", a.jobDescription || ""),
  interview_prep: (a) => runInterviewPrep(a.jobDescription || "", a.resumeText),
  linkedin: (a) => runLinkedInOptimizer(a.profileText || ""),
};
