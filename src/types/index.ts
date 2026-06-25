// ============================================================================
// CareerOS — Shared Types
// ============================================================================

export type Plan = "free" | "pro" | "lifetime";

export type AnalysisType =
  | "resume_analysis"
  | "job_match"
  | "resume_tailoring"
  | "cover_letter"
  | "interview_prep"
  | "linkedin";

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "oa"
  | "interview"
  | "offer"
  | "rejected";

// ─── DB row types ───────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  plan: Plan;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  lifetime_purchase_at: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  user_id: string;
  storage_path: string;
  file_name: string;
  raw_text: string | null;
  file_size: number | null;
  created_at: string;
}

export interface Analysis {
  id: string;
  user_id: string;
  resume_id: string | null;
  type: AnalysisType;
  input_hash: string | null;
  result: AnalysisResult;
  job_description: string | null;
  created_at: string;
}

export interface Application {
  id: string;
  user_id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  url: string | null;
  notes: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
}

// ─── AI Result Types (one per tool — must match lib/ai/schemas.ts) ──────────

export interface ResumeAnalysisResult {
  atsScore: number;
  healthScore: number;
  summary: string;
  strengths: string[];
  weaknesses: {
    issue: string;
    severity: "high" | "med" | "low";
    fix: string;
  }[];
  missingKeywords: string[];
  recruiterFeedback: string;
  improvementPlan: string[];
}

export interface JobMatchResult {
  matchScore: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: string[];
  missingKeywords: string[];
  improvements: { area: string; suggestion: string }[];
}

export interface BulletDiff {
  original: string;
  tailored: string;
  reason: string;
}

export interface ResumeTailoringResult {
  tailoredSummary: string;
  tailoredBullets: string[];
  addedKeywords: string[];
  changesExplained: { change: string; reason: string }[];
  bulletDiffs: BulletDiff[];
  atsFriendlyVersion: string;
}

export interface ParsedProfileResult {
  name: string;
  title: string;
  years_experience: number;
  skills: string[];
}

export interface CoverLetterResult {
  coverLetter: string;
  highlightedStrengths: string[];
}

export interface InterviewPrepResult {
  technicalQuestions: { question: string; guidance: string }[];
  behavioralQuestions: { question: string; guidance: string }[];
  starExamples: { question: string; situation: string; task: string; action: string; result: string }[];
  preparationTips: string[];
}

export interface LinkedInResult {
  headline: string;
  about: string;
  recommendedSkills: string[];
  improvementTips: string[];
  optimizedExperience?: {
    company: string;
    title: string;
    original: string;
    optimized: string;
    metricsAdded: boolean;
  }[];
}

export type AnalysisResult =
  | ResumeAnalysisResult
  | JobMatchResult
  | ResumeTailoringResult
  | CoverLetterResult
  | InterviewPrepResult
  | LinkedInResult;

// ─── Usage ──────────────────────────────────────────────────────────────────

export interface UsageCheck {
  allowed: boolean;
  used: number;
  monthly_limit: number;
  plan: Plan;
}

export const FREE_LIMIT_PER_TOOL = 2;

export const TOOL_LABELS: Record<AnalysisType, string> = {
  resume_analysis: "Resume Analyzer",
  job_match: "Job Match",
  resume_tailoring: "Resume Tailoring",
  cover_letter: "Cover Letter",
  interview_prep: "Interview Prep",
  linkedin: "LinkedIn Optimizer",
};

export const APPLICATION_STATUSES: { value: ApplicationStatus; label: string }[] = [
  { value: "saved", label: "Saved" },
  { value: "applied", label: "Applied" },
  { value: "oa", label: "OA" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
];
