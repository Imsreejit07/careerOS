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
  summary: z.string().min(20).max(2000),
  strengths: z.array(z.string().min(4).max(1000)).min(1).max(8),
  weaknesses: z
    .object({
      issue: z.string().min(4).max(1000),
      severity: z.enum(["high", "med", "low"]),
      fix: z.string().min(4).max(2000),
    })
    .array()
    .min(0)
    .max(10),
  missingKeywords: z.array(z.string().min(2).max(200)).max(30),
  recruiterFeedback: z.string().min(20).max(5000),
  improvementPlan: z.array(z.string().min(4).max(1000)).min(1).max(10),
});
export type ResumeAnalysisParsed = z.infer<typeof ResumeAnalysisSchema>;

export const JobMatchSchema = z.object({
  matchScore: score,
  summary: z.string().min(20).max(2000),
  matchedSkills: z.array(z.string().min(2).max(200)).max(40),
  missingSkills: z.array(z.string().min(2).max(200)).max(40),
  missingKeywords: z.array(z.string().min(2).max(200)).max(40),
  improvements: z
    .object({
      area: z.string().min(4).max(500),
      suggestion: z.string().min(4).max(2000),
    })
    .array()
    .min(1)
    .max(8),
});
export type JobMatchParsed = z.infer<typeof JobMatchSchema>;

export const ResumeTailoringSchema = z.object({
  tailoredSummary: z.string().min(20).max(2000),
  tailoredBullets: z.array(z.string().min(10).max(2000)).min(1).max(12),
  addedKeywords: z.array(z.string().min(2).max(200)).max(30),
  changesExplained: z
    .object({
      change: z.string().min(4).max(1000),
      reason: z.string().min(4).max(2000),
    })
    .array()
    .min(1)
    .max(10),
  atsFriendlyVersion: z.string().min(50).max(20000),
});
export type ResumeTailoringParsed = z.infer<typeof ResumeTailoringSchema>;

export const CoverLetterSchema = z.object({
  coverLetter: z.string().min(150).max(10000),
  highlightedStrengths: z.array(z.string().min(4).max(1000)).min(1).max(8),
});
export type CoverLetterParsed = z.infer<typeof CoverLetterSchema>;

export const InterviewPrepSchema = z.object({
  technicalQuestions: z
    .object({
      question: z.string().min(8).max(1000),
      guidance: z.string().min(4).max(3000),
    })
    .array()
    .min(3)
    .max(8),
  behavioralQuestions: z
    .object({
      question: z.string().min(8).max(1000),
      guidance: z.string().min(4).max(3000),
    })
    .array()
    .min(3)
    .max(8),
  starExamples: z
    .object({
      question: z.string().min(8).max(1000),
      situation: z.string().min(4).max(3000),
      task: z.string().min(4).max(3000),
      action: z.string().min(4).max(3000),
      result: z.string().min(4).max(3000),
    })
    .array()
    .min(1)
    .max(5),
  preparationTips: z.array(z.string().min(4).max(1000)).min(2).max(10),
});
export type InterviewPrepParsed = z.infer<typeof InterviewPrepSchema>;

export const LinkedInSchema = z.object({
  headline: z.string().min(10).max(300),
  about: z.string().min(80).max(10000),
  recommendedSkills: z.array(z.string().min(2).max(200)).min(1).max(50),
  improvementTips: z.array(z.string().min(4).max(1000)).min(1).max(10),
  optimizedExperience: z
    .object({
      company: z.string().min(1).max(200),
      title: z.string().min(1).max(200),
      original: z.string().min(4).max(500),
      optimized: z.string().min(4).max(500),
      metricsAdded: z.boolean(),
    })
    .array()
    .optional(),
});
export type LinkedInParsed = z.infer<typeof LinkedInSchema>;

export const SpeechAnalysisSchema = z.object({
  score: score,
  feedback: z.string().min(10).max(2000),
  starAnalysis: z.object({
    situation: z.string().min(2).max(1000),
    task: z.string().min(2).max(1000),
    action: z.string().min(2).max(1000),
    result: z.string().min(2).max(1000),
  }),
  improvementTips: z.array(z.string().min(2).max(1000)).min(1).max(10),
});
export type SpeechAnalysisParsed = z.infer<typeof SpeechAnalysisSchema>;

export const CodingOcrSolverSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(10).max(3000),
  approach: z.string().min(10).max(3000),
  complexity: z.object({
    time: z.string().min(2).max(100),
    space: z.string().min(2).max(100),
  }),
  codeSolutions: z
    .object({
      language: z.enum(["python", "typescript", "cpp"]),
      code: z.string().min(10).max(10000),
    })
    .array()
    .min(1)
    .max(3),
});
export type CodingOcrSolverParsed = z.infer<typeof CodingOcrSolverSchema>;

export const SystemDesignSimulationSchema = z.object({
  score: score,
  summary: z.string().min(10).max(2000),
  nodeMetrics: z
    .object({
      id: z.string(),
      qps: z.number(),
      utilization: z.number().min(0).max(100),
      status: z.enum(["healthy", "warning", "critical"]),
    })
    .array(),
  bottlenecks: z.array(z.string().min(2).max(500)),
  cascadingFailures: z.array(z.string().min(2).max(1000)),
  recommendations: z.array(z.string().min(2).max(1000)).min(1).max(10),
});
export type SystemDesignSimulationParsed = z.infer<typeof SystemDesignSimulationSchema>;

export const CVQuestResumeQuestionsSchema = z.object({
  questions: z
    .object({
      project: z.string().min(2).max(200),
      question: z.string().min(10).max(1000),
      expectedKeywords: z.array(z.string().min(1).max(100)).min(1).max(10),
    })
    .array()
    .min(1)
    .max(10),
});
export type CVQuestResumeQuestionsParsed = z.infer<typeof CVQuestResumeQuestionsSchema>;

export const schemaFor = {
  resume_analysis: ResumeAnalysisSchema,
  job_match: JobMatchSchema,
  resume_tailoring: ResumeTailoringSchema,
  cover_letter: CoverLetterSchema,
  interview_prep: InterviewPrepSchema,
  linkedin: LinkedInSchema,
} as const;

