"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Analysis, Resume, Application } from "@/types";

export interface DashboardData {
  resumes: Resume[];
  recentAnalyses: Analysis[];
  applications: Application[];
  stats: {
    resumes_count: number;
    analyses_count: number;
    applications_count: number;
    applications_by_status: Record<string, number>;
    weekly_analyses: number;
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: stats } = await supabase.rpc("get_dashboard_stats");

  const { data: resumes } = await supabase
    .from("resumes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: recentAnalyses } = await supabase
    .from("analyses")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: applications } = await supabase
    .from("applications")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(10);

  const statsList = stats as unknown as {
    resumes_count: number;
    analyses_count: number;
    applications_count: number;
    applications_by_status: Record<string, number>;
    weekly_analyses: number;
  }[];
  return {
    resumes: resumes || [],
    recentAnalyses: (recentAnalyses as unknown as Analysis[]) || [],
    applications: (applications as Application[]) || [],
    stats: statsList?.[0]
      ? {
          resumes_count: statsList[0].resumes_count,
          analyses_count: statsList[0].analyses_count,
          applications_count: statsList[0].applications_count,
          applications_by_status: (statsList[0].applications_by_status as Record<string, number>) || {},
          weekly_analyses: statsList[0].weekly_analyses,
        }
      : {
          resumes_count: 0,
          analyses_count: 0,
          applications_count: 0,
          applications_by_status: {},
          weekly_analyses: 0,
        },
  };
}
