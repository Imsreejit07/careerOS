"use client";

import { useState } from "react";
import { Linkedin, Loader2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis } from "@/actions/analyze";
import { copyToClipboard } from "@/lib/utils";
import type { LinkedInResult } from "@/types";

export default function LinkedInPage() {
  const [profileText, setProfileText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LinkedInResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  async function handleOptimize() {
    if (!profileText.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "linkedin",
      profileText: profileText.trim(),
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as LinkedInResult);
    } else {
      setError(res.error);
    }
  }

  async function handleCopy(field: string, text: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">LinkedIn Optimizer</h1>
        <p className="text-sm text-muted-foreground">
          Paste your current LinkedIn profile text for an optimized headline, about, and skills.
        </p>
      </div>

      {!result && !error && !loading && (
        <Card className="glass">
          <CardContent className="space-y-4 p-6">
            <div className="space-y-2">
              <Label htmlFor="profile">Your LinkedIn Profile Text</Label>
              <Textarea
                id="profile"
                placeholder="Paste your current LinkedIn headline, about section, and experience text here…"
                value={profileText}
                onChange={(e) => setProfileText(e.target.value)}
                rows={8}
              />
              <p className="text-xs text-muted-foreground">
                Include your headline, about section, and any experience bullets for best results.
              </p>
            </div>
            <Button onClick={handleOptimize} disabled={!profileText.trim()}>
              <Linkedin className="h-4 w-4" />
              Optimize Profile
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <LoadingSkeleton label="Optimizing your LinkedIn profile…" />}
      {error && <ErrorState message={error} onRetry={handleOptimize} />}

      {result && (
        <div className="space-y-4">
          {/* Headline */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Optimized Headline</CardTitle>
                <Button variant="outline" size="sm" onClick={() => handleCopy("headline", result.headline)}>
                  {copiedField === "headline" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  Copy
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="rounded-lg border border-border bg-card/40 p-4 text-sm text-foreground/90">
                {result.headline}
              </p>
            </CardContent>
          </Card>

          {/* About */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Optimized About Section</CardTitle>
                <Button variant="outline" size="sm" onClick={() => handleCopy("about", result.about)}>
                  {copiedField === "about" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  Copy
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap rounded-lg border border-border bg-card/40 p-4 text-sm leading-relaxed text-foreground/90">
                {result.about}
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recommended Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {result.recommendedSkills.map((s, i) => (
                  <Badge key={i} variant="default" className="text-xs">{s}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Improvement Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {result.improvementTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-medium text-primary">
                      {i + 1}
                    </span>
                    <span className="text-foreground/90">{tip}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <UpgradePrompt trigger="after_linkedin" />
          <Button variant="outline" onClick={() => { setResult(null); setError(null); }}>
            Optimize another profile
          </Button>
        </div>
      )}
    </div>
  );
}
