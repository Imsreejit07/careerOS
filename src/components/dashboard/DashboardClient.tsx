"use client";

import React from "react";
import Link from "next/link";
import {
  FileText,
  Target,
  PenLine,
  GraduationCap,
  ListTodo,
  ArrowRight,
  TrendingUp,
  BarChart3,
  Briefcase,
  Compass,
  Calendar,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TOOL_LABELS, type Plan, type Analysis } from "@/types";
import { timeAgo } from "@/lib/utils";

interface DashboardClientProps {
  plan: Plan;
  stats: {
    resumes_count: number;
    analyses_count: number;
    weekly_analyses: number;
    applications_count: number;
  };
  recentAnalyses: Analysis[];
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
}

export function DashboardClient({
  plan,
  stats,
  recentAnalyses,
  careerScore,
  roadmap,
  recommendations,
  workspaceTimeline,
}: DashboardClientProps) {
  const quickActions = [
    { label: "Analyze Resume", href: "/resume", icon: FileText, color: "text-[#5ed29c]", desc: "Check ATS readiness and keyword gaps" },
    { label: "Match to Job", href: "/job-match", icon: Target, color: "text-emerald-400", desc: "Compare skills against target roles" },
    { label: "Cover Letter", href: "/cover-letter", icon: PenLine, color: "text-sky-400", desc: "Draft tailored role applications" },
    { label: "Interview Prep", href: "/interview", icon: GraduationCap, color: "text-amber-400", desc: "Practice voice, coding, and design" },
    { label: "Roadmap", href: "/career-roadmap", icon: Compass, color: "text-indigo-400", desc: "Track skill milestones by role" },
    { label: "Orbit Pipeline", href: "/tracker", icon: ListTodo, color: "text-rose-400", desc: "Manage stages, tasks, and contacts" },
  ];

  const planLabel =
    plan === "lifetime" ? "Lifetime" : plan === "pro" ? "Pro" : "Free plan";

  const readinessTier =
    careerScore >= 85
      ? "Interview Ready"
      : careerScore >= 65
        ? "Strong"
        : careerScore > 0
          ? "In Progress"
          : "Not scored";

  const circumference = 2 * Math.PI * 50;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-white/[0.06] pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white font-display">
            Overview
          </h1>
          <p className="mt-1 text-sm text-neutral-400 flex items-center gap-2">
            <span>{planLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{stats.applications_count} roles in Orbit Pipeline</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          {plan === "free" && (
            <Button
              size="sm"
              className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold text-xs h-9 px-4 whitespace-nowrap"
              asChild
            >
              <Link href="/upgrade">Upgrade plan</Link>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.06] text-xs h-9 px-4 whitespace-nowrap"
            asChild
          >
            <Link href="/resume">Upload resume</Link>
          </Button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatItem icon={FileText} label="Resumes" value={stats.resumes_count} color="text-sky-400" />
        <StatItem
          icon={BarChart3}
          label="Analyses run"
          value={stats.analyses_count}
          color="text-[#5ed29c]"
          sub={`+${stats.weekly_analyses} this week`}
        />
        <StatItem icon={Briefcase} label="Orbit Pipeline" value={stats.applications_count} color="text-indigo-400" />
        <StatItem icon={TrendingUp} label="Weekly activity" value={stats.weekly_analyses} color="text-amber-400" />
      </div>

      {/* Core Overview Row */}
      <div className="grid gap-6 md:grid-cols-3 items-stretch">
        {/* Readiness Gauge */}
        <Card className="border border-white/[0.08] bg-[#0c1311] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <h2 className="font-semibold text-neutral-200">Resume Readiness</h2>
            <span className="text-neutral-400">{readinessTier}</span>
          </div>

          <div className="flex items-center justify-center my-6 relative">
            <div className="relative flex items-center justify-center h-28 w-28">
              <div className="text-center z-10">
                <span className="font-mono text-3xl font-semibold text-white tabular-nums tracking-tight">
                  {careerScore}
                </span>
                <span className="font-mono text-[11px] text-neutral-500 block mt-0.5">/ 100</span>
              </div>
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  fill="transparent"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="4"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  fill="transparent"
                  stroke="#5ed29c"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (circumference * Math.min(100, Math.max(0, careerScore))) / 100}
                />
              </svg>
            </div>
          </div>

          <p className="text-center text-xs text-neutral-400">
            Target milestone: <span className="text-neutral-200 font-medium tabular-nums">88+</span>
          </p>
        </Card>

        {/* Roadmap Progress */}
        <Card className="border border-white/[0.08] bg-[#0c1311] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <h2 className="font-semibold text-neutral-200">Active Roadmap</h2>
            <span className="font-mono text-neutral-400 tabular-nums">
              {roadmap.currentStep}/{roadmap.totalSteps}
            </span>
          </div>

          <div className="space-y-4 my-auto py-4">
            <div>
              <p className="text-sm font-semibold text-white flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#5ed29c] shrink-0" />
                <span className="truncate">{roadmap.roadmapTitle}</span>
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                {roadmap.roleName} · <span className="tabular-nums">{roadmap.skillGaps}</span> skill gaps left
              </p>
            </div>
            <div className="w-full bg-white/[0.06] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#5ed29c] h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, roadmap.progress))}%` }}
              />
            </div>
            <p className="font-mono text-xs text-neutral-400 tabular-nums">
              {roadmap.progress}% complete
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="w-full border-white/[0.1] bg-white/[0.02] hover:bg-white/[0.06] text-white text-xs h-9"
            asChild
          >
            <Link href="/career-roadmap">
              Open roadmap <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Link>
          </Button>
        </Card>

        {/* Actionable Recommendations */}
        <Card className="border border-white/[0.08] bg-[#0c1311] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 text-xs">
            <h2 className="font-semibold text-neutral-200">Next Actions</h2>
            <span className="font-mono text-neutral-500 tabular-nums">{recommendations.length}</span>
          </div>

          <div className="flex-1 divide-y divide-white/[0.06] py-1">
            {recommendations.slice(0, 3).map((rec) => (
              <div key={rec.id} className="py-3 text-xs space-y-1">
                <p className="text-[11px] font-medium text-[#5ed29c]">{rec.category}</p>
                <p className="text-neutral-300 leading-relaxed">{rec.text}</p>
              </div>
            ))}
          </div>

          <Link
            href="/resume"
            className="pt-2 text-xs text-neutral-400 hover:text-white flex items-center justify-center gap-1 transition-colors"
          >
            Review resume <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* Quick Tools Grid */}
      <div>
        <h2 className="text-sm font-semibold text-neutral-200 mb-4">Workspaces</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((a) => (
            <Link key={a.href} href={a.href} prefetch={true} className="group block">
              <Card className="border border-white/[0.08] bg-[#0c1311] hover:border-[#5ed29c]/35 transition-colors duration-150">
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.08] ${a.color}`}
                  >
                    <a.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white leading-snug">{a.label}</p>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">{a.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-neutral-500 group-hover:text-[#5ed29c] transition-colors shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Activity & Recent Analyses */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-white/[0.08] bg-[#0c1311] p-5">
          <CardHeader className="p-0 pb-4 border-b border-white/[0.06] flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-neutral-200 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#5ed29c]" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-5">
            <div className="relative pl-6 space-y-5 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-white/[0.08]">
              {workspaceTimeline.map((e, idx) => (
                <TimelineEvent
                  key={idx}
                  title={e.title}
                  time={e.time}
                  desc={e.desc}
                  status={e.status}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-white/[0.08] bg-[#0c1311] p-5">
          <CardHeader className="p-0 pb-4 border-b border-white/[0.06]">
            <CardTitle className="text-sm font-semibold text-neutral-200 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#5ed29c]" /> Analysis History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-3">
            {recentAnalyses.length === 0 ? (
              <p className="text-xs text-neutral-400 py-8 text-center">
                No analyses yet. Upload a resume to run your first check.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {recentAnalyses.slice(0, 5).map((a) => (
                  <Link
                    key={a.id}
                    href={
                      a.type === "resume_analysis"
                        ? `/resume/${a.id}`
                        : a.type === "job_match"
                          ? `/job-match?view=${a.id}`
                          : "/resume"
                    }
                    className="flex items-center justify-between py-3.5 text-xs hover:text-white transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-medium text-neutral-200 group-hover:text-[#5ed29c] transition-colors truncate">
                        {TOOL_LABELS[a.type] || a.type}
                      </span>
                      <span className="text-neutral-600" aria-hidden="true">·</span>
                      <span className="text-neutral-400 tabular-nums shrink-0">
                        {timeAgo(a.created_at)}
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-neutral-500 group-hover:text-[#5ed29c] shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatItem({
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
    <Card className="border border-white/[0.08] bg-[#0c1311]">
      <CardContent className="flex items-center gap-3.5 p-4">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.08] ${color}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-xl font-semibold tracking-tight text-white leading-none tabular-nums">
            {value}
          </p>
          <p className="text-xs text-neutral-400 truncate mt-1.5">{label}</p>
          {sub && <p className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function TimelineEvent({
  title,
  time,
  desc,
  status,
}: {
  title: string;
  time: string;
  desc: string;
  status: "success" | "info";
}) {
  return (
    <div className="relative text-xs">
      <div
        className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${
          status === "success" ? "bg-[#5ed29c]" : "bg-neutral-500"
        }`}
      />
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-semibold text-white leading-none">{title}</h4>
        <span className="text-[11px] text-neutral-500 tabular-nums shrink-0">{time}</span>
      </div>
      <p className="text-neutral-400 mt-1 text-xs leading-relaxed">{desc}</p>
    </div>
  );
}
