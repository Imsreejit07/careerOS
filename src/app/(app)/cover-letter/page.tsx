"use client";

import { useState, useEffect, useCallback } from "react";
import { PenLine, Loader2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis, getToolUsage } from "@/actions/analyze";
import { copyToClipboard } from "@/lib/utils";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import type { CoverLetterResult, UsageCheck } from "@/types";

export default function CoverLetterPage() {
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CoverLetterResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("cover_letter");
    setUsage(res);
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  async function handleGenerate() {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "cover_letter",
      jobDescription: jobDescription.trim(),
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as CoverLetterResult);
      await loadUsage();
    } else {
      setError(res.error);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const ok = await copyToClipboard(result.coverLetter);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Cover Letter</h1>
          <p className="text-sm text-muted-foreground">
            Generate a tailored cover letter for any job posting.
          </p>
        </div>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="cover letters" />}

      {!result && !error && !loading && (
        usage && !usage.allowed ? (
          <UpgradePrompt
            variant="card"
            title="Cover Letter Generation Limit Reached"
            description="You have used both of your free cover letter generations. Upgrade to unlock infinite AI tailored cover letters and resume tailors."
            trigger="limit_reached"
          />
        ) : (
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
            </div>
            <Button onClick={handleGenerate} disabled={!jobDescription.trim()}>
              <PenLine className="h-4 w-4" />
              Generate Cover Letter
            </Button>
          </CardContent>
        </Card>
        )
      )}

      {loading && <LoadingSkeleton label="Writing your cover letter…" />}
      {error && <ErrorState message={error} onRetry={handleGenerate} />}

      {result && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Your Cover Letter</CardTitle>
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap rounded-lg border border-border bg-card/40 p-5 text-sm leading-relaxed text-foreground/90">
                {result.coverLetter}
              </div>
            </CardContent>
          </Card>

          {result.highlightedStrengths.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Highlighted Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {result.highlightedStrengths.map((s, i) => (
                    <Badge key={i} variant="default" className="text-xs">
                      {s}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <UpgradePrompt trigger="after_cover_letter" />
          <Button variant="outline" onClick={() => { setResult(null); setError(null); }}>
            Generate another
          </Button>
        </div>
      )}
    </div>
  );
}
