"use client";

import { useState } from "react";
import { Wand2, Loader2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis } from "@/actions/analyze";
import { listResumes } from "@/actions/resume";
import { copyToClipboard } from "@/lib/utils";
import type { ResumeTailoringResult, Resume } from "@/types";

export default function ResumeTailoringPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResumeTailoringResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load resumes on mount
  if (!loaded) {
    listResumes().then(setResumes).finally(() => setLoaded(true));
  }

  async function handleTailor() {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "resume_tailoring",
      resumeId: selectedResumeId || undefined,
      jobDescription: jobDescription.trim(),
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as ResumeTailoringResult);
    } else {
      setError(res.error);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const ok = await copyToClipboard(result.atsFriendlyVersion);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Resume Tailoring</h1>
        <p className="text-sm text-muted-foreground">
          Rewrite your resume to maximize match for a specific job posting.
        </p>
      </div>

      {!result && !error && !loading && (
        <Card className="glass">
          <CardContent className="space-y-4 p-6">
            {resumes.length > 0 && (
              <div className="space-y-2">
                <Label>Select Resume (optional)</Label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background/40 px-3 py-2 text-sm"
                >
                  <option value="">— No resume selected —</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.file_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="jd">Job Description</Label>
              <Textarea
                id="jd"
                placeholder="Paste the full job description…"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={8}
              />
            </div>
            <Button onClick={handleTailor} disabled={!jobDescription.trim()}>
              <Wand2 className="h-4 w-4" />
              Tailor Resume
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <LoadingSkeleton label="Tailoring your resume…" />}
      {error && <ErrorState message={error} onRetry={handleTailor} />}

      {result && (
        <div className="space-y-4">
          {/* Tailored summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Tailored Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-foreground/90">
                {result.tailoredSummary}
              </p>
            </CardContent>
          </Card>

          {/* Tailored bullets */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Key Experience Bullets</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.tailoredBullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span className="text-foreground/90">{b}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Keywords added */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Keywords Incorporated</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {result.addedKeywords.map((kw, i) => (
                  <Badge key={i} variant="default" className="text-xs">{kw}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Changes explained */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Changes Explained</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {result.changesExplained.map((c, i) => (
                  <li key={i} className="space-y-1">
                    <p className="text-sm font-medium text-foreground">{c.change}</p>
                    <p className="text-xs text-muted-foreground">{c.reason}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* ATS-friendly version */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">ATS-Friendly Version</CardTitle>
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap rounded-lg border border-border bg-card/40 p-5 text-sm leading-relaxed text-foreground/90 font-mono">
                {result.atsFriendlyVersion}
              </div>
            </CardContent>
          </Card>

          <UpgradePrompt trigger="after_tailoring" />
          <Button variant="outline" onClick={() => { setResult(null); setError(null); }}>
            Tailor for another job
          </Button>
        </div>
      )}
    </div>
  );
}
