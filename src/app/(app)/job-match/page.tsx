"use client";

import { useState, useEffect, useCallback } from "react";
import { Target, Loader2, Sparkles, RefreshCw, ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScoreRing } from "@/components/shared/score-ring";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { runAnalysis, parseResumeWithNlp, getToolUsage } from "@/actions/analyze";
import { listResumes } from "@/actions/resume";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import type { JobMatchResult, Resume, ParsedProfileResult, UsageCheck } from "@/types";

export default function JobMatchPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [sandboxText, setSandboxText] = useState("");
  
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [reEvaluating, setReEvaluating] = useState(false);
  const [result, setResult] = useState<JobMatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState<ParsedProfileResult | null>(null);
  const [profileCache, setProfileCache] = useState<Record<string, ParsedProfileResult>>({});
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("job_match");
    setUsage(res);
  }, []);

  // Load resumes and usage on mount
  useEffect(() => {
    async function load() {
      const data = await listResumes();
      setResumes(data);
      if (data.length > 0) {
        setResumeId(data[0].id);
        setSandboxText(data[0].raw_text || "");
      }
      loadUsage();
    }
    load();
  }, [loadUsage]);

  // Load profile metadata when selected resume changes
  useEffect(() => {
    if (!resumeId) {
      setProfileData(null);
      return;
    }
    if (profileCache[resumeId]) {
      setProfileData(profileCache[resumeId]);
      return;
    }
    let active = true;
    async function fetchProfile() {
      setProfileLoading(true);
      const res = await parseResumeWithNlp(resumeId);
      if (!active) return;
      setProfileLoading(false);
      if (res) {
        setProfileData(res);
        setProfileCache(prev => ({ ...prev, [resumeId]: res }));
      } else {
        setProfileData(null);
      }
    }
    fetchProfile();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId]);

  // Update sandbox text when selected resume changes
  function handleResumeChange(id: string) {
    setResumeId(id);
    const selected = resumes.find((r) => r.id === id);
    setSandboxText(selected?.raw_text || "");
    setResult(null);
  }

  async function handleAnalyze() {
    if (!jobDescription.trim() || !resumeId) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "job_match",
      resumeId,
      jobDescription: jobDescription.trim(),
      customResumeText: sandboxText.trim() || undefined,
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as JobMatchResult);
      await loadUsage();
    } else {
      setError(res.error);
    }
  }

  async function handleReEvaluate() {
    if (!jobDescription.trim() || !resumeId) return;
    setReEvaluating(true);
    const res = await runAnalysis({
      type: "job_match",
      resumeId,
      jobDescription: jobDescription.trim(),
      customResumeText: sandboxText.trim() || undefined,
    });
    setReEvaluating(false);
    if (res.success) {
      setResult(res.result as JobMatchResult);
      await loadUsage();
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in text-foreground">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-gradient">ATS Match & Resume Sandbox</h1>
        <p className="text-sm text-muted-foreground">
          Compare your resume against a target job description and edit your resume bullets in our sandbox to optimize your match score.
        </p>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="job matches" />}

      {!result && !error && !loading && (
        usage && !usage.allowed ? (
          <UpgradePrompt
            variant="card"
            title="Job Match Limit Reached"
            description="You have used both of your free ATS Job Matches. Upgrade to Pro monthly or Lifetime access to unlock infinite job matching and tailors."
            trigger="limit_reached"
          />
        ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {/* Left Column: Selector & Profile Status */}
          <div className="space-y-4 md:col-span-1">
            <Card className="glass border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-primary" />
                  Select Resume Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resume-select" className="text-xs text-muted-foreground">Resume File</Label>
                  <select
                    id="resume-select"
                    value={resumeId}
                    onChange={(e) => handleResumeChange(e.target.value)}
                    className="w-full bg-background border border-border p-2.5 rounded-lg text-sm text-foreground outline-none transition hover:border-primary/40 focus:border-primary"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.file_name}
                      </option>
                    ))}
                    {resumes.length === 0 && (
                      <option value="">No resumes found. Please upload one first.</option>
                    )}
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* Profile Detail Card */}
            <Card className="glass border-border overflow-hidden relative">
              <CardHeader className="pb-3 border-b border-border/45 bg-muted/20">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
                  👤 Master Profile Status
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {profileLoading ? (
                  <div className="space-y-3 py-2">
                    <div className="h-4 w-2/3 bg-muted animate-pulse rounded" />
                    <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
                    <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      <div className="h-5 w-12 bg-muted animate-pulse rounded" />
                      <div className="h-5 w-16 bg-muted animate-pulse rounded" />
                      <div className="h-5 w-14 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                ) : profileData ? (
                  <div className="space-y-3">
                    <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs px-2.5 py-1 rounded-full w-fit font-medium flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Profile Ingested
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground leading-tight">{profileData.name}</p>
                      <p className="text-xs text-muted-foreground font-medium">{profileData.title}</p>
                      <p className="text-xs text-muted-foreground">{profileData.years_experience} Years Experience</p>
                    </div>

                    <Separator className="border-border/40" />

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        🛠️ Ingested Skills ({profileData.skills.length})
                      </p>
                      <div className="flex flex-wrap gap-1 max-h-[180px] overflow-y-auto pr-1">
                        {profileData.skills.map((skill, index) => (
                          <span
                            key={index}
                            className="bg-slate-900 border border-slate-800 text-sky-400 text-[10px] px-2 py-0.5 rounded transition hover:bg-slate-800 hover:text-sky-300 font-mono"
                          >
                            {skill}
                          </span>
                        ))}
                        {profileData.skills.length === 0 && (
                          <span className="text-xs text-muted-foreground italic">No skills parsed.</span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground">Select a resume to inspect profile.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Job Description Textarea */}
          <div className="md:col-span-2 space-y-4">
            <Card className="glass border-border h-full flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <Target className="h-4 w-4 text-primary" />
                  Job Description
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
                <Textarea
                  id="jd"
                  placeholder="Paste the full job description or requirements here..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="flex-1 min-h-[220px] bg-background/40"
                  rows={8}
                />
                <Button onClick={handleAnalyze} disabled={!jobDescription.trim() || !resumeId} className="w-full mt-4">
                  <Target className="h-4 w-4 mr-2" />
                  Analyze ATS Match
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
        )
      )}

      {loading && <LoadingSkeleton label="Comparing resume to job description, calculating match metrics..." />}

      {error && (
        <ErrorState
          message={error}
          onRetry={handleAnalyze}
        />
      )}

      {result && (
        <div className="space-y-4 animate-fade-in">
          {/* Back button */}
          <Button variant="ghost" size="sm" onClick={() => { setResult(null); setError(null); }} className="text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to config
          </Button>

          {/* Sandbox Split Workspace Layout */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Column: ATS Score & Analytics */}
            <div className="space-y-4">
              {/* ATS Match Score */}
              <Card className="glass border-border/80">
                <CardHeader className="pb-3 border-b border-border/40">
                  <CardTitle className="text-sm font-bold">ATS Grading Report</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                  <ScoreRing score={result.matchScore} label="Match" size={130} />
                  <h2 className="text-base font-semibold">
                    {result.matchScore >= 75
                      ? "Strong match — apply with confidence."
                      : result.matchScore >= 55
                        ? "Moderate match. Tailor your resume to improve odds."
                        : "Low match. Significant gaps to address."}
                  </h2>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
                    {result.summary}
                  </p>
                </CardContent>
              </Card>

              {/* Matched vs Missing Skills */}
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                <Card className="bg-emerald-500/5 border-emerald-500/20">
                  <CardHeader className="p-3 border-b border-emerald-500/10">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Matched Skills ({result.matchedSkills.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3">
                    <div className="flex flex-wrap gap-1 max-h-48 overflow-y-auto pr-1">
                      {result.matchedSkills.map((s, i) => (
                        <Badge key={i} variant="success" className="text-[10px] bg-emerald-500/10 border-emerald-500/20">
                          {s}
                        </Badge>
                      ))}
                      {result.matchedSkills.length === 0 && <span className="text-xs text-muted-foreground italic">None matched.</span>}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-destructive/5 border-destructive/20">
                  <CardHeader className="p-3 border-b border-destructive/10">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-rose-400">
                      Missing Skills ({result.missingSkills.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3">
                    <div className="flex flex-wrap gap-1 max-h-48 overflow-y-auto pr-1">
                      {result.missingSkills.map((s, i) => (
                        <Badge key={i} variant="destructive" className="text-[10px] bg-rose-500/10 border-rose-500/20">
                          {s}
                        </Badge>
                      ))}
                      {result.missingSkills.length === 0 && <span className="text-xs text-muted-foreground italic">None missing.</span>}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Missing keywords */}
              {result.missingKeywords.length > 0 && (
                <Card className="bg-amber-500/5 border-amber-500/20">
                  <CardHeader className="p-3 border-b border-amber-500/10">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Missing ATS Keywords ({result.missingKeywords.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3">
                    <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto pr-1">
                      {result.missingKeywords.map((kw, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px] bg-amber-500/10 border-amber-500/20">
                          {kw}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Improvements */}
              <Card>
                <CardHeader className="p-4 border-b border-border/40">
                  <CardTitle className="text-sm font-bold">Suggested Optimizations</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <ul className="space-y-3">
                    {result.improvements.map((imp, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs md:text-sm">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                          {i + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-foreground leading-none">{imp.area}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{imp.suggestion}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Resume Sandbox Workspace */}
            <div className="space-y-4">
              <Card className="glass border-border/80 h-full flex flex-col">
                <CardHeader className="pb-3 border-b border-border/40">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Resume Sandbox Optimizer
                      </CardTitle>
                      <CardDescription className="text-[11px] mt-0.5">
                        Edit your resume details below (integrate missing keywords) and re-test your score.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex-1 flex flex-col min-h-[350px]">
                    <Textarea
                      value={sandboxText}
                      onChange={(e) => setSandboxText(e.target.value)}
                      placeholder="Resume content loading..."
                      className="flex-1 text-xs font-mono bg-background/50 border border-border p-3 leading-relaxed outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleReEvaluate}
                      disabled={reEvaluating || !sandboxText.trim()}
                      className="w-full"
                    >
                      {reEvaluating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Re-Evaluating Match...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Re-Evaluate ATS Match
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <UpgradePrompt trigger="after_job_match" />
        </div>
      )}
    </div>
  );
}
