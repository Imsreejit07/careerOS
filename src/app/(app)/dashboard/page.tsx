import { getDashboardData } from "@/actions/dashboard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getCurrentProfile } from "@/actions/auth";
import { redirect } from "next/navigation";
import type { Plan } from "@/types";

interface DashboardPageProps {
  searchParams: Promise<{ plan?: Plan }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  const data = await getDashboardData(profile.id, {
    created_at: profile.created_at,
    email: profile.email,
  });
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

