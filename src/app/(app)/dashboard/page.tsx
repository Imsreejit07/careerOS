import Link from "next/link";
import {
  FileText,
  Target,
  PenLine,
  GraduationCap,
  Linkedin,
  ListTodo,
  ArrowRight,
  TrendingUp,
  BarChart3,
  Briefcase,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { EmptyState } from "@/components/shared/empty-state";
import { getDashboardData } from "@/actions/dashboard";
import { formatDate, timeAgo } from "@/lib/utils";
import { TOOL_LABELS, type Plan, type Analysis } from "@/types";

interface DashboardPageProps {
  searchParams: Promise<{ plan?: Plan }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const data = await getDashboardData();

  const hasData =
    data.stats.analyses_count > 0 ||
    data.stats.resumes_count > 0 ||
    data.stats.applications_count > 0;

  const quickActions = [
    { label: "Analyze Resume", href: "/resume", icon: FileText, color: "text-blue-400" },
    { label: "Match to Job", href: "/job-match", icon: Target, color: "text-emerald-400" },
    { label: "Cover Letter", href: "/cover-letter", icon: PenLine, color: "text-violet-400" },
    { label: "Interview Prep", href: "/interview", icon: GraduationCap, color: "text-amber-400" },
    { label: "LinkedIn", href: "/linkedin", icon: Linkedin, color: "text-sky-400" },
    { label: "Tracker", href: "/tracker", icon: ListTodo, color: "text-rose-400" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Your career activity at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={params.plan === "free" ? "secondary" : "default"}>
            {params.plan === "lifetime"
              ? "Lifetime"
              : params.plan === "pro"
                ? "Pro"
                : "Free"}
          </Badge>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={FileText}
          label="Resumes"
          value={data.stats.resumes_count}
          color="text-blue-400"
        />
        <StatCard
          icon={BarChart3}
          label="Analyses"
          value={data.stats.analyses_count}
          color="text-emerald-400"
          sub={`+${data.stats.weekly_analyses} this week`}
        />
        <StatCard
          icon={Briefcase}
          label="Applications"
          value={data.stats.applications_count}
          color="text-violet-400"
        />
        <StatCard
          icon={TrendingUp}
          label="Weekly Activity"
          value={data.stats.weekly_analyses}
          color="text-amber-400"
        />
      </div>

      {/* Empty state OR content */}
      {!hasData && (
        <div className="space-y-6">
          <EmptyState
            icon={TrendingUp}
            title="Welcome to CareerOS"
            description="Upload your resume and start landing interviews. Your dashboard will fill up as you use the tools."
            action={
              <Button asChild>
                <Link href="/resume">
                  Upload your first resume
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
          <QuickActionsGrid actions={quickActions} />
        </div>
      )}

      {hasData && (
        <>
          {/* Quick actions */}
          <QuickActionsGrid actions={quickActions} />

          {/* Recent analyses */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent Analyses</CardTitle>
            </CardHeader>
            <CardContent>
              {data.recentAnalyses.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No analyses yet. Run your first one from the tools above.
                </p>
              ) : (
                <div className="space-y-2">
                  {data.recentAnalyses.map((a) => (
                    <Link
                      key={a.id}
                      href={
                        a.type === "resume_analysis"
                          ? `/resume/${a.id}`
                          : a.type === "job_match"
                            ? `/job-match?view=${a.id}`
                            : "#"
                      }
                      className="flex items-center justify-between rounded-lg border border-border bg-card/40 px-4 py-3 text-sm transition-colors hover:bg-accent"
                    >
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="text-xs">
                          {TOOL_LABELS[a.type] || a.type}
                        </Badge>
                        <span className="text-muted-foreground">
                          {timeAgo(a.created_at)}
                        </span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upgrade prompt — always visible on free */}
          {params.plan === "free" && (
            <UpgradePrompt trigger="dashboard" />
          )}
        </>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  sub,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
  sub?: string;
}) {
  return (
    <Card className="glass">
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg bg-card/80 ${color}`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
          {sub && (
            <p className="text-[10px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function QuickActionsGrid({
  actions,
}: {
  actions: { label: string; href: string; icon: React.ElementType; color: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {actions.map((a) => (
        <Link key={a.href} href={a.href}>
          <Card className="group h-full transition-colors hover:border-primary/30 hover:bg-card/80">
            <CardContent className="flex items-center gap-3 p-4">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-card/80 ${a.color}`}>
                <a.icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{a.label}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
