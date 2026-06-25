import { getDashboardData } from "@/actions/dashboard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getCachedAuthUser, getCachedProfile } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { Plan } from "@/types";

interface DashboardPageProps {
  searchParams: Promise<{ plan?: Plan }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  
  const user = await getCachedAuthUser();
  if (!user) {
    redirect("/login");
  }

  const [data, profile] = await Promise.all([
    getDashboardData(user.id),
    getCachedProfile(user.id),
  ]);

  const plan = (profile?.plan as Plan) || params.plan || "free";

  return (
    <DashboardClient
      plan={plan}
      stats={data.stats}
      recentAnalyses={data.recentAnalyses}
      careerScore={data.careerScore}
      roadmap={data.roadmap}
      recommendations={data.recommendations}
      workspaceTimeline={data.workspaceTimeline}
    />
  );
}

