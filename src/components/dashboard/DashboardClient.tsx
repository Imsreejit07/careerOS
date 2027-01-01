"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  Sparkles,
  Compass,
  Award,
  Cpu,
  Calendar,
  Clock,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TOOL_LABELS, type Plan, type Analysis } from "@/types";
import { timeAgo, formatINR } from "@/lib/utils";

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
  const [activeTab, setActiveTab] = useState<"overview" | "recommendations">("overview");


  const quickActions = [
    { label: "Analyze Resume", href: "/resume", icon: FileText, color: "text-[#5ed29c]", desc: "Score ATS compatibility" },
    { label: "Match to Job", href: "/job-match", icon: Target, color: "text-emerald-400", desc: "Compare skill coverage" },
    { label: "Cover Letter", href: "/cover-letter", icon: PenLine, color: "text-violet-400", desc: "AI-generated tailored pitch" },
    { label: "Interview Prep", href: "/interview", icon: GraduationCap, color: "text-amber-400", desc: "Simulate speech & logic" },
    { label: "Career Roadmap", href: "/career-roadmap", icon: Compass, color: "text-sky-400", desc: "Skill tree & progression" },
    { label: "Tracker Pipeline", href: "/tracker", icon: ListTodo, color: "text-rose-400", desc: "Organize target applications" },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-1">
      {/* Top Welcome Title & Accent Pill */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
            CAREER OPERATING SYSTEM
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-white font-display mt-2">
            Workspace Console
          </h1>
          <p className="text-xs text-neutral-400">
            Real-time analytics and tracking indicators.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-white/5 border border-white/10 text-neutral-300 font-semibold text-xs py-1 px-3">
            Plan Level: {plan === "lifetime" ? "Lifetime Premium" : plan === "pro" ? "Pro Member" : "Free Tier"}
          </Badge>
          {plan === "free" && (
            <Button
              size="sm"
              className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.2)]"
              asChild
            >
              <Link href="/upgrade">Upgrade Plan</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Grid of OS Widgets & Score */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Core Metric Widget - Career Score Gauge */}
        <Card className="premium-glass luxury-border border-none p-5 flex flex-col justify-between h-[250px] relative overflow-hidden bg-white/[0.01]">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Award className="h-28 w-28 text-[#5ed29c]" />
          </div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">CAREER METRIC SCORE</h3>
            <Badge className="bg-[#5ed29c]/10 text-[#5ed29c] border border-[#5ed29c]/20 text-[9px]">ATS LEVEL B</Badge>
          </div>

          <div className="flex items-center justify-center my-4 relative">
            {/* Radial score display */}
            <div className="relative flex items-center justify-center h-28 w-28 rounded-full border-2 border-dashed border-white/5 bg-white/[0.01]">
              <div className="text-center">
                <span className="text-3xl font-extrabold text-white tracking-tight">{careerScore}</span>
                <span className="text-xs text-neutral-500 block mt-0.5">/ 100</span>
              </div>
              <svg className="absolute inset-0 h-full w-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r="50"
                  fill="transparent"
                  stroke="#5ed29c"
                  strokeWidth="3"
                  strokeDasharray="314"
                  strokeDashoffset={314 - (314 * careerScore) / 100}
                  className="opacity-60"
                />
              </svg>
            </div>
          </div>

          <div className="text-center text-[10px] text-neutral-400">
            Next milestone target: <span className="text-white font-bold">Interview Ready (88+)</span>
          </div>
        </Card>

        {/* Large Insight Widget - Active Progress Tree */}
        <Card className="premium-glass luxury-border border-none p-5 flex flex-col justify-between h-[250px] bg-white/[0.01]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">ROADMAP MILESTONE</h3>
            <Badge className="bg-sky-400/10 text-sky-400 border border-sky-400/20 text-[9px]">IN PROGRESS</Badge>
          </div>

          <div className="space-y-4 my-auto">
            <div className="flex justify-between items-center text-xs">
              <span className="text-white font-bold flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#5ed29c]" /> {roadmap.roadmapTitle}
              </span>
              <span className="text-neutral-400 font-mono text-[10px]">Step {roadmap.currentStep} of {roadmap.totalSteps}</span>
            </div>
            <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
              <div className="bg-[#5ed29c] h-1.5 rounded-full" style={{ width: `${roadmap.progress}%` }} />
            </div>
            <div className="p-3 bg-white/[0.02] border border-white/5 rounded-lg flex items-center justify-between">
              <span className="text-[10px] text-neutral-400">Target role: {roadmap.roleName}</span>
              <span className="text-[10px] text-[#5ed29c] font-bold">{roadmap.skillGaps} Skill Gaps remaining</span>
            </div>
          </div>


          <Button size="sm" className="w-full bg-white/5 hover:bg-white/10 text-white text-[11px]" asChild>
            <Link href="/career-roadmap">
              Open Interactive Roadmap <ArrowRight className="h-3 w-3 ml-1.5" />
            </Link>
          </Button>
        </Card>

        {/* AI Recommendations Panel */}
        <Card className="premium-glass luxury-border border-none p-5 flex flex-col justify-between h-[250px] bg-white/[0.01]">
          <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
            <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#5ed29c]" /> INSIGHT ENGINE
            </h3>
            <span className="text-[9px] text-[#5ed29c] font-mono tracking-widest">[ LIVE ]</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1">
            {recommendations.map((rec) => (
              <div key={rec.id} className="text-[11px] flex gap-2 items-start bg-white/[0.01] border border-white/5 p-2 rounded-lg">
                <Badge className="bg-[#5ed29c]/15 text-[#5ed29c] border-none text-[8px] font-extrabold uppercase scale-90 -ml-1">
                  {rec.category}
                </Badge>
                <p className="text-neutral-300 leading-normal flex-1 truncate-2-lines">{rec.text}</p>
              </div>
            ))}
          </div>

          <Link href="/resume" className="text-[10px] text-neutral-400 hover:text-white text-center flex items-center justify-center gap-1">
            View all suggestions <ChevronRight className="h-3 w-3" />
          </Link>
        </Card>
      </div>

      {/* Row Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatItem icon={FileText} label="Resumes Uploaded" value={stats.resumes_count} color="text-blue-400" />
        <StatItem icon={BarChart3} label="AI Analyses Completed" value={stats.analyses_count} color="text-[#5ed29c]" sub={`+${stats.weekly_analyses} this week`} />
        <StatItem icon={Briefcase} label="Pipeline Applications" value={stats.applications_count} color="text-violet-400" />
        <StatItem icon={TrendingUp} label="Weekly Velocity" value={stats.weekly_analyses} color="text-amber-400" />
      </div>

      {/* Quick Tools Grid */}
      <div>
        <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase mb-4">PLATFORM SERVICES</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((a) => (
            <Link key={a.href} href={a.href} prefetch={true}>
              <Card className="premium-glass luxury-border border-none bg-white/[0.01] group hover:bg-white/[0.03] transition-colors duration-150">
                <CardContent className="flex items-center gap-4 p-4.5">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.02] border border-white/[0.06] ${a.color} group-hover:scale-105 transition-transform`}>
                    <a.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white leading-snug">{a.label}</p>
                    <p className="text-[10px] text-neutral-400 truncate mt-0.5">{a.desc}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-neutral-500 opacity-0 group-hover:opacity-100 group-hover:text-white transition-all transform translate-x-[-4px] group-hover:translate-x-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Two column grid: Activity timeline & Recent analyses */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Activity Timeline */}
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5">
          <CardHeader className="p-0 pb-4 border-b border-white/5 flex flex-row items-center justify-between">
            <CardTitle className="text-xs font-bold tracking-wider text-neutral-400 uppercase flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#5ed29c]" /> WORKSPACE TIMELINE
            </CardTitle>
            <Badge className="bg-[#5ed29c]/10 text-[#5ed29c] border-none text-[9px]">REALTIME</Badge>
          </CardHeader>
          <CardContent className="p-0 pt-4">
            <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[1px] before:bg-white/5">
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

        {/* Recent Analyses Log */}
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5">
          <CardHeader className="p-0 pb-4 border-b border-white/5">
            <CardTitle className="text-xs font-bold tracking-wider text-neutral-400 uppercase flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#5ed29c]" /> SYSTEM ANALYSES LOG
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-4">
            {recentAnalyses.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">
                No analyses recorded. Kick off a run inside the Resume workspace.
              </p>
            ) : (
              <div className="space-y-2">
                {recentAnalyses.slice(0, 4).map((a) => (
                  <Link
                    key={a.id}
                    href={
                      a.type === "resume_analysis"
                        ? `/resume/${a.id}`
                        : a.type === "job_match"
                          ? `/job-match?view=${a.id}`
                          : "#"
                    }
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.01] px-4 py-3.5 text-xs transition hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3">
                      <Badge className="bg-white/5 border border-white/10 text-neutral-300 text-[10px] font-semibold">
                        {TOOL_LABELS[a.type] || a.type}
                      </Badge>
                      <span className="text-neutral-400 font-medium">
                        {timeAgo(a.created_at)}
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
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
    <Card className="premium-glass luxury-border border-none bg-white/[0.01]">
      <CardContent className="flex items-center gap-3.5 p-4.5">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.03] border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${color}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0">
          <p className="text-xl font-bold tracking-tight text-white leading-none">{value}</p>
          <p className="text-[10px] font-semibold text-neutral-400 truncate mt-1">{label}</p>
          {sub && <p className="text-[9px] text-neutral-500 mt-0.5">{sub}</p>}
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
      <div className={`absolute left-[-19px] top-1.5 h-2 w-2 rounded-full ring-[4px] ${status === "success" ? "bg-[#5ed29c] ring-[#5ed29c]/20" : "bg-neutral-500 ring-neutral-500/20"}`} />
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-bold text-white leading-none">{title}</h4>
        <span className="text-[10px] text-neutral-500 shrink-0">{time}</span>
      </div>
      <p className="text-neutral-400 mt-1 text-[11px] leading-relaxed">{desc}</p>
    </div>
  );
}
