"use client";

import { useState } from "react";
import { Target, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScoreRing } from "@/components/shared/score-ring";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis } from "@/actions/analyze";
import type { JobMatchResult } from "@/types";

export default function JobMatchPage() {
  const [resumeId, setResumeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<JobMatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "job_match",
      resumeId: resumeId || undefined,
      jobDescription: jobDescription.trim(),
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as JobMatchResult);
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Job Match</h1>
        <p className="text-sm text-muted-foreground">
          Paste a job description to see how well your resume matches.
        </p>
      </div>

      {!result && !error && !loading && (
        <Card className="glass">
          <CardContent className="space-y-4 p-6">
            <div className="space-y-2">
              <Label htmlFor="jd">Job Description</Label>
              <Textarea
                id="jd"
                placeholder="Paste the full job description here…"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={8}
              />
              <p className="text-xs text-muted-foreground">
                Include the full description for best results.
              </p>
            </div>
            <Button onClick={handleAnalyze} disabled={!jobDescription.trim()}>
              <Target className="h-4 w-4" />
              Analyze Match
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <LoadingSkeleton label="Analyzing job match…" />}

      {error && (
        <ErrorState
          message={error}
          onRetry={handleAnalyze}
        />
      )}

      {result && (
        <div className="space-y-4">
          {/* Score */}
          <Card className="glass">
            <CardContent className="flex flex-col items-center gap-3 p-6">
              <ScoreRing score={result.matchScore} label="Match" size={150} />
              <h2 className="text-base font-semibold">
                {result.matchScore >= 75
                  ? "Strong match — apply with confidence."
                  : result.matchScore >= 55
                    ? "Moderate match. Tailor your resume to improve odds."
                    : "Low match. Significant gaps to address."}
              </h2>
              <p className="max-w-md text-center text-sm text-muted-foreground">
                {result.summary}
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Matched skills */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-success">
                  Matched Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {result.matchedSkills.map((s, i) => (
                    <Badge key={i} variant="success" className="text-xs">
                      {s}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Missing skills */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-destructive">
                  Missing Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {result.missingSkills.map((s, i) => (
                    <Badge key={i} variant="destructive" className="text-xs">
                      {s}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Missing keywords */}
          {result.missingKeywords.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-warning">
                  Missing ATS Keywords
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
              </CardContent>
            </Card>
          )}

          {/* Improvements */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Suggested Improvements</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.improvements.map((imp, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-medium text-primary">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-medium text-foreground">{imp.area}</p>
                      <p className="text-xs text-muted-foreground">{imp.suggestion}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <UpgradePrompt trigger="after_job_match" />

          <Button variant="outline" onClick={() => { setResult(null); setError(null); }}>
            Analyze another job
          </Button>
        </div>
      )}
    </div>
  );
}
