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
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Resume Analysis</h1>
          <p className="text-sm text-muted-foreground">
            Analyzed {timeAgo(analysis.created_at)}
          </p>
        </div>
      </div>

      {/* Score rings */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="glass">
          <CardContent className="flex flex-col items-center gap-3 p-6">
            <ScoreRing score={result.atsScore} label="ATS Score" size={140} />
            <div className="text-center">
              <h2 className="text-base font-semibold text-foreground">
                ATS Compatibility
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {result.atsScore >= 80
                  ? "Well-optimized for applicant tracking systems."
                  : result.atsScore >= 60
                    ? "Some ATS issues detected. See fixes below."
                    : "Significant ATS barriers. Prioritize these fixes."}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="flex flex-col items-center gap-3 p-6">
            <ScoreRing score={result.healthScore} label="Health" size={140} />
            <div className="text-center">
              <h2 className="text-base font-semibold text-foreground">
                Resume Health
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {result.healthScore >= 80
                  ? "Strong overall. Minor tweaks could push it higher."
                  : result.healthScore >= 60
                    ? "Decent foundation. Several areas to strengthen."
                    : "Needs significant improvement. Follow the plan."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-primary" />
            Recruiter Feedback
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
            {result.recruiterFeedback}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-foreground/70">
            {result.summary}
          </p>
        </CardContent>
      </Card>

      {/* Strengths + Weaknesses side by side */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-success" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                  <span className="text-foreground/90">{s}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-destructive" />
              Weaknesses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {result.weaknesses.map((w, i) => (
                <li key={i} className="space-y-1">
                  <div className="flex items-center gap-2">
                    {w.severity === "high" ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" />
                    ) : w.severity === "med" ? (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-warning" />
                    ) : (
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <Badge
                      variant={
                        w.severity === "high"
                          ? "destructive"
                          : w.severity === "med"
                            ? "warning"
                            : "secondary"
                      }
                      className="text-[10px] px-1.5"
                    >
                      {w.severity === "high" ? "High" : w.severity === "med" ? "Med" : "Low"}
                    </Badge>
                    <span className="text-sm font-medium text-foreground">{w.issue}</span>
                  </div>
                  <p className="ml-5.5 text-xs text-muted-foreground">{w.fix}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Missing Keywords */}
      {result.missingKeywords.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Search className="h-4 w-4 text-warning" />
              Missing Keywords
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {result.missingKeywords.map((kw, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {kw}
                </Badge>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Adding these keywords to your resume can significantly improve ATS matching.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Improvement Plan */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-primary" />
            Improvement Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2">
            {result.improvementPlan.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-medium text-primary">
                  {i + 1}
                </span>
                <span className="text-foreground/90">{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Upgrade prompt after seeing results */}
      {profile?.plan === "free" && (
        <UpgradePrompt trigger="after_analysis" />
      )}
    </div>
  );
}
