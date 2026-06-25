"use client";

import { useState, useEffect, useCallback } from "react";
import { Wand2, Copy, Check, Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis, getToolUsage } from "@/actions/analyze";
import { listResumes } from "@/actions/resume";
import { copyToClipboard } from "@/lib/utils";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import type { ResumeTailoringResult, Resume, UsageCheck } from "@/types";

export default function ResumeTailoringPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResumeTailoringResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("resume_tailoring");
    setUsage(res);
  }, []);

  // Load resumes and usage on mount
  useEffect(() => {
    listResumes().then(setResumes);
    loadUsage();
  }, [loadUsage]);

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
      await loadUsage();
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

  function handleDownload() {
    if (!result) return;
    const blob = new Blob([result.atsFriendlyVersion], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tailored_resume.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in text-foreground">
      <div>
        <h1 className="text-xl font-bold text-foreground">Resume Tailoring</h1>
        <p className="text-sm text-muted-foreground">
          Rewrite your resume to maximize match for a specific job posting.
        </p>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="resume tailors" />}

      {!result && !error && !loading && (
        usage && !usage.allowed ? (
          <UpgradePrompt
            variant="card"
            title="Resume Tailor Limit Reached"
            description="You have used both of your free resume tailorings. Upgrade to Pro monthly or Lifetime access to unlock infinite resume tailoring and ATS optimizations."
            trigger="limit_reached"
          />
        ) : (
          <Card className="glass">
          <CardContent className="space-y-4 p-6">
            {resumes.length > 0 && (
              <div className="space-y-2">
                <Label>Select Resume (optional)</Label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background/40 px-3 py-2 text-sm text-foreground outline-none transition hover:border-primary/40 focus:border-primary"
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
              <Wand2 className="h-4 w-4 mr-2" />
              Tailor Resume
            </Button>
          </CardContent>
        </Card>
        )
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

          {/* Bullet Point Diff View */}
          {result.bulletDiffs && result.bulletDiffs.length > 0 ? (
            <Card className="glass border-border">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-base flex items-center gap-1.5 font-bold">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Bullet Point Diff View
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Review how experience items have been optimized using the Action Verb + Task + Metric structure.
                </p>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {result.bulletDiffs.map((diff, i) => (
                  <div key={i} className="border border-border/50 rounded-lg overflow-hidden bg-background/20 p-4 space-y-3">
                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Original bullet */}
                      <div className="rounded-lg bg-red-500/5 border border-red-500/10 p-3 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Original Bullet {i + 1}</span>
                        <p className="text-xs text-foreground/80 leading-relaxed">{diff.original}</p>
                      </div>
                      
                      {/* Tailored bullet */}
                      <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/10 p-3 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Tailored Bullet {i + 1}</span>
                        <p className="text-xs text-foreground leading-relaxed font-medium">{diff.tailored}</p>
                      </div>
                    </div>
                    
                    {/* Rationale explanation */}
                    <div className="flex items-start gap-2 bg-blue-500/5 border border-blue-500/10 p-2.5 rounded text-xs text-muted-foreground">
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-[10px] text-blue-400">💡</span>
                      <p className="leading-relaxed">
                        <strong className="text-foreground/90">Rationale:</strong> {diff.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            /* Key Experience Bullets fallback */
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
          )}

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

          {/* Changes explained fallback (only if bulletDiffs was empty) */}
          {(!result.bulletDiffs || result.bulletDiffs.length === 0) && (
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
          )}

          {/* ATS-friendly version */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">ATS-Friendly Version</CardTitle>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    {copied ? <Check className="h-4 w-4 mr-1.5" /> : <Copy className="h-4 w-4 mr-1.5" />}
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownload}>
                    <Download className="h-4 w-4 mr-1.5" />
                    Download (.md)
                  </Button>
                </div>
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
