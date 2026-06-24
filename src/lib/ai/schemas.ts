import { z } from "zod";

// ============================================================================
// Zod schemas — strict validation contracts for every Gemini response.
// These guarantee the JSON we render is always the shape we expect.
// Any response that doesn't match → retried once → then surfaced as error.
// ============================================================================

const score = z.number().min(0).max(100);

export const ResumeAnalysisSchema = z.object({
  atsScore: score,
  healthScore: score,
  summary: z.string().min(20).max(600),
  strengths: z.array(z.string().min(4).max(200)).min(1).max(8),
  weaknesses: z
    .object({
      issue: z.string().min(4).max(200),
      severity: z.enum(["high", "med", "low"]),
      fix: z.string().min(4).max(300),
    })
    .array()
    .min(0)
    .max(10),
  missingKeywords: z.array(z.string().min(2).max(60)).max(30),
  recruiterFeedback: z.string().min(20).max(800),
  improvementPlan: z.array(z.string().min(4).max(250)).min(1).max(10),
});
export type ResumeAnalysisParsed = z.infer<typeof ResumeAnalysisSchema>;

export const JobMatchSchema = z.object({
  matchScore: score,
  summary: z.string().min(20).max(500),
  matchedSkills: z.array(z.string().min(2).max(60)).max(40),
  missingSkills: z.array(z.string().min(2).max(60)).max(40),
  missingKeywords: z.array(z.string().min(2).max(60)).max(40),
  improvements: z
    .object({
      area: z.string().min(4).max(80),
      suggestion: z.string().min(4).max(300),
    })
    .array()
    .min(1)
    .max(8),
});
export type JobMatchParsed = z.infer<typeof JobMatchSchema>;

export const ResumeTailoringSchema = z.object({
  tailoredSummary: z.string().min(20).max(500),
  tailoredBullets: z.array(z.string().min(10).max(400)).min(1).max(12),
  addedKeywords: z.array(z.string().min(2).max(60)).max(30),
  changesExplained: z
    .object({
      change: z.string().min(4).max(200),
      reason: z.string().min(4).max(300),
    })
    .array()
    .min(1)
    .max(10),
  atsFriendlyVersion: z.string().min(50).max(4000),
});
export type ResumeTailoringParsed = z.infer<typeof ResumeTailoringSchema>;

export const CoverLetterSchema = z.object({
  coverLetter: z.string().min(150).max(2500),
  highlightedStrengths: z.array(z.string().min(4).max(200)).min(1).max(8),
});
export type CoverLetterParsed = z.infer<typeof CoverLetterSchema>;

export const InterviewPrepSchema = z.object({
  technicalQuestions: z
    .object({
      question: z.string().min(8).max(300),
      guidance: z.string().min(4).max(400),
    })
    .array()
    .min(3)
    .max(8),
  behavioralQuestions: z
    .object({
      question: z.string().min(8).max(300),
      guidance: z.string().min(4).max(400),
    })
    .array()
    .min(3)
    .max(8),
  starExamples: z
    .object({
      question: z.string().min(8).max(300),
      situation: z.string().min(4).max(400),
      task: z.string().min(4).max(400),
      action: z.string().min(4).max(400),
      result: z.string().min(4).max(400),
    })
    .array()
    .min(1)
    .max(5),
  preparationTips: z.array(z.string().min(4).max(250)).min(2).max(10),
});
export type InterviewPrepParsed = z.infer<typeof InterviewPrepSchema>;

export const LinkedInSchema = z.object({
  headline: z.string().min(10).max(220),
  about: z.string().min(80).max(2600),
  recommendedSkills: z.array(z.string().min(2).max(60)).min(1).max(30),
  improvementTips: z.array(z.string().min(4).max(300)).min(1).max(10),
});
export type LinkedInParsed = z.infer<typeof LinkedInSchema>;

export const schemaFor = {
  resume_analysis: ResumeAnalysisSchema,
  job_match: JobMatchSchema,
  resume_tailoring: ResumeTailoringSchema,
  cover_letter: CoverLetterSchema,
  interview_prep: InterviewPrepSchema,
  linkedin: LinkedInSchema,
} as const;
