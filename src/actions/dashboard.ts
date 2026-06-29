"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { parseResumeProfile } from "@/lib/matcher";
import { timeAgo } from "@/lib/utils";
import type { Analysis, Resume, Application } from "@/types";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

export interface DashboardData {
  resumes: Resume[];
  recentAnalyses: Analysis[];
  applications: Application[];
  careerScore: number;
  roadmap: {
    roleName: string;
    roadmapTitle: string;
    currentStep: number;
    totalSteps: number;
    skillGaps: number;
    progress: number;
  };
  recommendations: {
    id: string;
    category: string;
    text: string;
    impact: string;
    tool: string;
  }[];
  workspaceTimeline: {
    title: string;
    time: string;
    desc: string;
    status: "success" | "info";
  }[];
  stats: {
    resumes_count: number;
    analyses_count: number;
    applications_count: number;
    applications_by_status: Record<string, number>;
    weekly_analyses: number;
  };
}

export async function getDashboardData(userId?: string): Promise<DashboardData> {
  const { userId: clerkUserId } = await auth();
  
  let activeUserId = userId;
  if (!activeUserId) {
    if (!clerkUserId) throw new Error("Not authenticated");
    activeUserId = getUuidFromClerkId(clerkUserId);
  }

  const supabase = createSupabaseAdminClient();
  const weeklyWindowStart = new Date();
  weeklyWindowStart.setDate(weeklyWindowStart.getDate() - 7);

  // Run database queries in parallel
  const [
    resumesCountRes,
    analysesCountRes,
    applicationsCountRes,
    weeklyAnalysesCountRes,
    applicationsStatusRes,
    resumesRes,
    analysesRes,
    appsRes,
    latestResumeAnalysisRes,
  ] = await Promise.all([
    supabase
      .from("resumes")
      .select("*", { count: "exact", head: true })
      .eq("user_id", activeUserId)
      .order("created_at", { ascending: false }),
    supabase
      .from("analyses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", activeUserId)
      .order("created_at", { ascending: false }),
    supabase
      .from("applications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", activeUserId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("analyses")
      .select("*", { count: "exact", head: true })
      .eq("user_id", activeUserId)
      .gte("created_at", weeklyWindowStart.toISOString()),
    supabase
      .from("applications")
      .select("status")
      .eq("user_id", activeUserId),
    supabase
      .from("resumes")
      .select("*")
      .eq("user_id", activeUserId)
      .order("created_at", { ascending: false }),
    supabase
      .from("analyses")
      .select("*")
      .eq("user_id", activeUserId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("applications")
      .select("*")
      .eq("user_id", activeUserId)
      .order("updated_at", { ascending: false })
      .limit(10),
    supabase
      .from("analyses")
      .select("*")
      .eq("user_id", activeUserId)
      .eq("type", "resume_analysis")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);

  const resumes = (resumesRes.data as Resume[]) || [];
  const recentAnalyses = (analysesRes.data as unknown as Analysis[]) || [];
  const applications = (appsRes.data as Application[]) || [];
  const latestResumeAnalysis = latestResumeAnalysisRes.data;
  const applicationsByStatus = ((applicationsStatusRes.data as Array<{ status: string | null }> | null) || []).reduce<Record<string, number>>((acc, row) => {
    const status = row.status || "unknown";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  // 1. Calculate dynamic career score
  let careerScore = 0;
  if (latestResumeAnalysis && latestResumeAnalysis.result) {
    const res = latestResumeAnalysis.result as { atsScore?: number };
    careerScore = res.atsScore || 0;
  }

  // 2. Parse latest profile to calculate roadmap progress dynamically
  let targetRole = "Software Engineer";
  let roadmapTitle = "General Software Engineering";
  let currentStep = 1;
  let totalSteps = 4;
  let skillGaps = 4;
  let roadmapProgress = 25;

  const latestResume = resumes[0];
  if (latestResume?.raw_text) {
    try {
      const parsedProfile = parseResumeProfile(latestResume.raw_text);
      targetRole = parsedProfile.title || "Software Engineer";
      const isFrontend = /frontend|react|ui|ux|web/i.test(targetRole);
      roadmapTitle = isFrontend ? "React Design Architecture" : "Distributed Systems & Databases";
      
      const userSkills = (parsedProfile.skills || []).map((s) => s.toLowerCase());
      const feSkills = ["javascript", "react", "tailwind", "typescript", "next.js", "testing"];
      const beSkills = ["node", "sql", "grpc", "redis", "docker", "caching"];
      const targetSkills = isFrontend ? feSkills : beSkills;
      
      let matchedCount = 0;
      targetSkills.forEach((ts) => {
        if (userSkills.some((us) => us.includes(ts) || ts.includes(us))) {
          matchedCount++;
        }
      });
      
      totalSteps = targetSkills.length;
      currentStep = Math.min(matchedCount + 1, totalSteps);
      skillGaps = totalSteps - matchedCount;
      roadmapProgress = Math.round((matchedCount / totalSteps) * 100);
      if (roadmapProgress === 0) {
        roadmapProgress = 15;
      }
    } catch (e) {
      console.warn("Failed to compile roadmap milestones:", e);
    }
  }

  // 3. Compile dynamic AI recommendations
  const recommendations: { id: string; category: string; text: string; impact: string; tool: string }[] = [];
  if (latestResumeAnalysis && latestResumeAnalysis.result) {
    const res = latestResumeAnalysis.result as {
      weaknesses?: { issue: string; severity: string }[];
      missingKeywords?: string[];
    };
    if (res.weaknesses && res.weaknesses.length > 0) {
      res.weaknesses.slice(0, 2).forEach((w, idx) => {
        recommendations.push({
          id: `rec-weak-${idx}`,
          category: "Resume",
          text: w.issue,
          impact: w.severity === "high" ? "High" : w.severity === "med" ? "Medium" : "Low",
          tool: "/resume",
        });
      });
    }
    if (res.missingKeywords && res.missingKeywords.length > 0) {
      const topKeywords = res.missingKeywords.slice(0, 2).join(", ");
      recommendations.push({
        id: "rec-skill-1",
        category: "Skills",
        text: `Add critical keywords like '${topKeywords}' to match target Frontend/Backend roles.`,
        impact: "High",
        tool: "/job-match",
      });
    }
  }

  // Fallback default recommendations
  if (recommendations.length === 0) {
    recommendations.push(
      {
        id: "rec-default-1",
        category: "Resume",
        text: "Upload your resume in the diagnostics panel to receive dynamic ATS optimization advice.",
        impact: "High",
        tool: "/resume",
      },
      {
        id: "rec-default-2",
        category: "Skills",
        text: "Run a job match evaluation against a target JD to discover critical skill gaps.",
        impact: "High",
        tool: "/job-match",
      },
      {
        id: "rec-default-3",
        category: "Interview",
        text: "Simulate a live system design interview to trace and resolve behavioral blockers.",
        impact: "Medium",
        tool: "/interview",
      }
    );
  }

  // 4. Construct live workspace timeline events
  const timelineEvents: { title: string; time: string; timestamp: number; desc: string; status: "success" | "info" }[] = [];

  // Profile Provision Event (Base event)
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("created_at, email")
      .eq("id", activeUserId)
      .single();
    if (profile) {
      timelineEvents.push({
        title: "Workspace Provisioned",
        time: timeAgo(profile.created_at),
        timestamp: new Date(profile.created_at).getTime(),
        desc: `Career Operating System shell initialized for account: ${profile.email}.`,
        status: "info",
      });
    }
  } catch {}

  // Resumes Uploaded Events
  resumes.slice(0, 3).forEach((r) => {
    timelineEvents.push({
      title: "Resume Document Parsed",
      time: timeAgo(r.created_at),
      timestamp: new Date(r.created_at).getTime(),
      desc: `Extracted text layers from upload "${r.file_name}"${r.file_size ? ` (${(r.file_size / 1024).toFixed(1)} KB)` : ""}.`,
      status: "success",
    });
  });

  // Analyses Events
  recentAnalyses.slice(0, 3).forEach((a) => {
    let title = "AI Analysis Completed";
    let desc = `Successfully compiled AI diagnostics scorecard.`;
    if (a.type === "resume_analysis") {
      const ats = (a.result as { atsScore?: number })?.atsScore || 0;
      title = "Resume Scoring Complete";
      desc = `ATS score indexed at ${ats}% for target engineering specifications.`;
    } else if (a.type === "job_match") {
      const match = (a.result as { matchScore?: number })?.matchScore || 0;
      title = "Job Matching Complete";
      desc = `Evaluated skill matching score at ${match}% against requirements.`;
    } else if (a.type === "interview_prep") {
      title = "Interview prep module loaded";
      desc = "Configured simulation drills and generated custom mock questions.";
    }

    timelineEvents.push({
      title,
      time: timeAgo(a.created_at),
      timestamp: new Date(a.created_at).getTime(),
      desc,
      status: a.type === "resume_analysis" ? "success" : "info",
    });
  });

  // Sort timeline by timestamp descending
  timelineEvents.sort((a, b) => b.timestamp - a.timestamp);

  return {
    resumes,
    recentAnalyses,
    applications,
    careerScore,
    roadmap: {
      roleName: targetRole,
      roadmapTitle,
      currentStep,
      totalSteps,
      skillGaps,
      progress: roadmapProgress,
    },
    recommendations,
    workspaceTimeline: timelineEvents.slice(0, 4).map((e) => ({
      title: e.title,
      time: e.time,
      desc: e.desc,
      status: e.status,
    })),
    stats: {
      resumes_count: resumesCountRes.count || 0,
      analyses_count: analysesCountRes.count || 0,
      applications_count: applicationsCountRes.count || 0,
      applications_by_status: applicationsByStatus,
      weekly_analyses: weeklyAnalysesCountRes.count || 0,
    },
  };
}
