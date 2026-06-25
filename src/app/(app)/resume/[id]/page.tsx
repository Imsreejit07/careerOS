import { notFound } from "next/navigation";
import { getAnalysis } from "@/actions/resume";
import { getCurrentProfile } from "@/actions/auth";
import { ScoreRing } from "@/components/shared/score-ring";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Lightbulb,
  Search,
  MessageSquare,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import type { ResumeAnalysisResult } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AnalysisResultPage({ params }: PageProps) {
  const { id } = await params;
  const analysis = await getAnalysis(id);

  if (!analysis || analysis.type !== "resume_analysis") {
    notFound();
  }

  const profile = await getCurrentProfile();
  const result = analysis.result as unknown as ResumeAnalysisResult;

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-fade-in text-neutral-200 px-1">
      {/* Top Title Section */}
      <div>
        <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
          DIAGNOSTIC REPORT
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-white font-display mt-2">
          ATS Diagnostics Log
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Analyzed {timeAgo(analysis.created_at)} · Compiled by Gemini LLM Console.
        </p>
      </div>

      {/* Score Rings (Gauges) Grid */}
      <div className="grid gap-6 sm:grid-cols-2">
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
          <CardContent className="flex flex-col items-center gap-4 p-6.5">
            <ScoreRing score={result.atsScore} label="ATS Score" size={140} />
            <div className="text-center space-y-1.5">
              <h2 className="text-sm font-bold text-white font-display">
                ATS Format Compatibility
              </h2>
              <p className="text-[11px] text-neutral-400 leading-normal max-w-xs mx-auto">
                {result.atsScore >= 80
                  ? "Highly optimized for layout, headers, and section structure parsing."
                  : result.atsScore >= 60
                    ? "Minor structural warnings. Adjusting section headers is recommended."
                    : "Significant parsing obstacles. Prioritize reconstruction immediately."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
          <CardContent className="flex flex-col items-center gap-4 p-6.5">
            <ScoreRing score={result.healthScore} label="Health" size={140} />
            <div className="text-center space-y-1.5">
              <h2 className="text-sm font-bold text-white font-display">
                Resume Health Index
              </h2>
              <p className="text-[11px] text-neutral-400 leading-normal max-w-xs mx-auto">
                {result.healthScore >= 80
                  ? "Strong impact metrics, concise experience, and active language structures."
                  : result.healthScore >= 60
                    ? "Foundation is solid. Expand on quantifiable results and project scale."
                    : "Lacks metrics or detail. Revise bullets to follow action verb structures."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recruiter Feedback */}
      <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
        <CardHeader className="pb-3 border-b border-white/5">
          <CardTitle className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
            <MessageSquare className="h-4 w-4 text-[#5ed29c]" />
            RECRUITER FEEDBACK & SYNTHESIS
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3.5">
          <p className="text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap font-sans">
            {result.recruiterFeedback}
          </p>
          <Separator className="bg-white/5" />
          <p className="text-xs leading-relaxed text-neutral-400 italic">
            {result.summary}
          </p>
        </CardContent>
      </Card>

      {/* Strengths & Weaknesses Side by Side */}
      <div className="grid gap-6 sm:grid-cols-2">
        {/* Strengths */}
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
          <CardHeader className="pb-3 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
              <CheckCircle2 className="h-4 w-4 text-[#5ed29c]" />
              KEY STRENGTHS IDENTIFIED
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-3.5">
              {result.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs text-neutral-300">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5ed29c]/80" />
                  <span className="leading-normal">{s}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Weaknesses */}
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
          <CardHeader className="pb-3 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
              <AlertCircle className="h-4 w-4 text-rose-400" />
              PRIORITY AREAS FOR IMPROVEMENT
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ul className="space-y-4">
              {result.weaknesses.map((w, i) => (
                <li key={i} className="space-y-1.5 border-b border-white/[0.03] pb-3 last:border-none last:pb-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {w.severity === "high" ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    ) : w.severity === "med" ? (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    ) : (
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    )}
                    <Badge
                      className={cn(
                        "text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 border-none",
                        w.severity === "high"
                          ? "bg-rose-500/10 text-rose-400"
                          : w.severity === "med"
                            ? "bg-amber-500/10 text-amber-400"
                            : "bg-sky-500/10 text-sky-400"
                      )}
                    >
                      {w.severity}
                    </Badge>
                    <span className="text-xs font-bold text-white leading-tight">{w.issue}</span>
                  </div>
                  <p className="ml-6 text-[11px] text-neutral-400 leading-normal">{w.fix}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Missing Keywords */}
      {result.missingKeywords && result.missingKeywords.length > 0 && (
        <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
          <CardHeader className="pb-3 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
              <Search className="h-4 w-4 text-[#5ed29c]" />
              MISSING INDUSTRY KEYWORDS
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-1.5">
              {result.missingKeywords.map((kw, i) => (
                <Badge
                  key={i}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 text-neutral-300 text-xs px-2.5 py-1 font-mono rounded"
                >
                  {kw}
                </Badge>
              ))}
            </div>
            <p className="mt-3 text-[10px] text-neutral-500 leading-normal">
              Inserting these core competencies naturally into your profile improves matching indexes inside AI screening filters.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Action Plan */}
      <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl">
        <CardHeader className="pb-3 border-b border-white/5">
          <CardTitle className="flex items-center gap-2 text-xs font-bold tracking-wider text-neutral-400 uppercase">
            <ClipboardList className="h-4 w-4 text-[#5ed29c]" />
            SEQUENTIAL RESOLUTION PIPELINE
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ol className="space-y-3.5">
            {result.improvementPlan.map((step, i) => (
              <li key={i} className="flex items-start gap-3.5 text-xs text-neutral-300">
                <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-[#5ed29c]/10 border border-[#5ed29c]/20 text-[10px] font-bold text-[#5ed29c]">
                  {i + 1}
                </span>
                <span className="leading-relaxed pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Premium Upgrade Promotion */}
      {profile?.plan === "free" && (
        <UpgradePrompt trigger="after_analysis" />
      )}
    </div>
  );
}
