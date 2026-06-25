"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Linkedin,
  PenSquare,
  Sparkles,
  SearchCode,
  CalendarDays,
  MessageSquareReply,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { getToolUsage } from "@/actions/analyze";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import type { UsageCheck } from "@/types";

import {
  writeLinkedInPostAction,
  extractHookFormulaAction,
  generateWeeklyContentPlannerAction,
  generateEngagementCommentAction,
  type PostWriterResponse,
  type HookExtractorResponse,
  type ContentPlanItem,
  type EngagementCommentResponse,
} from "@/actions/linkedin-skills";

import { runAnalysis } from "@/actions/analyze";
import type { LinkedInResult } from "@/types";

import { auditPost, scrubPost, type AuditResult, type ScrubResult } from "@/lib/linkedin-utils";

const FORMULAS_LIST = [
  { code: "F1", name: "Platform Risk Anaphora", desc: "Category/platform posts, product-as-fix", reach: "4,240 eng" },
  { code: "F2", name: "R.I.P. Category Obituary", desc: "Era-ending claims, industry pivots", reach: "3,822 eng" },
  { code: "F3", name: "Year-over-Year Pivot", desc: "Identity shifts, founder reflection", reach: "494 eng (3.74x)" },
  { code: "F4", name: "Time-Anchor Confession", desc: "Vulnerability, voice reset, ICP re-targeting", reach: "1,519+ eng" },
  { code: "F5", name: "Self-Proving Meta", desc: "Commitment-based posts, tests in public", reach: "1,082 eng" },
  { code: "F6", name: "Comment-Gate Lead Magnet", desc: "List building (use sparingly)", reach: "717-3,008 eng" },
  { code: "F7", name: "Odd-Precision Money Ledger", desc: "Founder build-log, cost breakdowns", reach: "1,755 eng (9.4x)" },
  { code: "F8", name: "Paid-vs-Free Reversal", desc: "Free framework give-away", reach: "550 eng (19.64x)" },
  { code: "F9", name: "Curiosity-Gap Teaser", desc: "Emergent behavior, behind-the-scenes", reach: "306 eng (4.25x)" },
  { code: "F10", name: "Contrarian + Historical Receipts", desc: "Sacred-cow takes, AI/tech cycles", reach: "3,083 eng" },
];

export default function LinkedInSkillsPage() {
  const [activeTab, setActiveTab] = useState<string>("writer");
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("linkedin");
    setUsage(res);
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  // 1. Post Writer States
  const [writerTopic, setWriterTopic] = useState("");
  const [writerAudience, setWriterAudience] = useState("");
  const [writerLength, setWriterLength] = useState<"short" | "medium" | "long">("medium");
  const [writerFormula, setWriterFormula] = useState("F1");
  const [writerContext, setWriterContext] = useState("");
  const [writerLoading, setWriterLoading] = useState(false);
  const [writerResult, setWriterResult] = useState<PostWriterResponse | null>(null);

  // 2. Humanizer & Audit States
  const [draftText, setDraftText] = useState("");
  const [scrubMode, setScrubMode] = useState<"forensic" | "strict" | "aesthetic" | "all">("strict");
  const [scrubResult, setScrubResult] = useState<ScrubResult | null>(null);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);

  // 3. Hook Extractor States
  const [extractorText, setExtractorText] = useState("");
  const [extractorLoading, setExtractorLoading] = useState(false);
  const [extractorResult, setExtractorResult] = useState<HookExtractorResponse | null>(null);

  // 4. Content Planner States
  const [plannerRole, setPlannerRole] = useState("");
  const [plannerAudience, setPlannerAudience] = useState("");
  const [plannerTopics, setPlannerTopics] = useState("");
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerResult, setPlannerResult] = useState<ContentPlanItem[] | null>(null);
  const [expandedPlanDay, setExpandedPlanDay] = useState<number | null>(null);

  // 5. Engagement Helper States
  const [engText, setEngText] = useState("");
  const [engPostContext, setEngPostContext] = useState("");
  const [engRelation, setEngRelation] = useState<"author-reply" | "viewer-comment">("author-reply");
  const [engLoading, setEngLoading] = useState(false);
  const [engResult, setEngResult] = useState<EngagementCommentResponse | null>(null);

  // 6. Legacy Profile Optimizer States
  const [profileText, setProfileText] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileResult, setProfileResult] = useState<LinkedInResult | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Clipboard copies
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Run audit whenever draft text changes
  useEffect(() => {
    if (draftText.trim()) {
      const res = auditPost(draftText);
      setAuditResult(res);
    } else {
      setAuditResult(null);
    }
  }, [draftText]);

  // Actions execution
  const handleWritePost = async () => {
    if (!writerTopic.trim() || !writerAudience.trim()) {
      toast.error("Please enter a topic and target audience.");
      return;
    }
    setWriterLoading(true);
    setWriterResult(null);
    const res = await writeLinkedInPostAction({
      topic: writerTopic,
      audience: writerAudience,
      length: writerLength,
      formulaCode: writerFormula,
      extraContext: writerContext,
    });
    setWriterLoading(false);
    if (res.success) {
      setWriterResult(res.result);
      await loadUsage();
      toast.success("Post drafted successfully!");
    } else {
      toast.error(res.error);
    }
  };

  const handleScrub = () => {
    if (!draftText.trim()) return;
    const res = scrubPost(draftText, scrubMode);
    setScrubResult(res);
    setDraftText(res.cleanedText);
    toast.success(`Post scrubbed using ${scrubMode} mode!`);
  };

  const handleExtractHook = async () => {
    if (!extractorText.trim()) {
      toast.error("Please enter a viral post draft.");
      return;
    }
    setExtractorLoading(true);
    setExtractorResult(null);
    const res = await extractHookFormulaAction(extractorText);
    setExtractorLoading(false);
    if (res.success) {
      setExtractorResult(res.result);
      await loadUsage();
      toast.success("Hook extracted!");
    } else {
      toast.error(res.error);
    }
  };

  const handleGeneratePlanner = async () => {
    if (!plannerRole.trim() || !plannerAudience.trim() || !plannerTopics.trim()) {
      toast.error("Please fill in role, audience, and core topics.");
      return;
    }
    setPlannerLoading(true);
    setPlannerResult(null);
    const topicsArr = plannerTopics.split(",").map((t) => t.trim()).filter(Boolean);
    const res = await generateWeeklyContentPlannerAction({
      role: plannerRole,
      targetAudience: plannerAudience,
      mainTopics: topicsArr,
    });
    setPlannerLoading(false);
    if (res.success) {
      setPlannerResult(res.result.plan);
      await loadUsage();
      toast.success("7-Day content plan generated!");
    } else {
      toast.error(res.error);
    }
  };

  const handleGenerateEngagement = async () => {
    if (!engText.trim()) {
      toast.error("Please paste the target comment or thread text.");
      return;
    }
    setEngLoading(true);
    setEngResult(null);
    const res = await generateEngagementCommentAction({
      threadText: engText,
      contextPost: engPostContext,
      relation: engRelation,
    });
    setEngLoading(false);
    if (res.success) {
      setEngResult(res.result);
      await loadUsage();
      toast.success("Engagement reply drafted!");
    } else {
      toast.error(res.error);
    }
  };

  // Original Profile Optimizer Action
  const handleOptimizeProfile = async () => {
    if (!profileText.trim()) return;
    setProfileLoading(true);
    setProfileError(null);
    setProfileResult(null);
    const res = await runAnalysis({
      type: "linkedin",
      profileText: profileText.trim(),
    });
    setProfileLoading(false);
    if (res.success) {
      setProfileResult(res.result as LinkedInResult);
      await loadUsage();
      toast.success("Profile optimized!");
    } else {
      setProfileError(res.error);
    }
  };

  // Helper to send Writer output directly to Humanizer
  const sendToHumanizer = (text: string) => {
    setDraftText(text);
    setActiveTab("humanizer");
    toast.success("Sent to Humanizer! Switch tabs to review.");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Linkedin className="h-6 w-6 text-primary" />
          LinkedIn Marketing & Writing Command Center
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Compose viral-ready hooks, audit drafts against the 2026 algorithm, scrub AI tells, plan B2B schedules, and engage commenters.
        </p>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="LinkedIn analyses" />}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 gap-1 h-auto p-1 bg-muted/65 border border-border">
          <TabsTrigger value="writer" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <PenSquare className="h-3.5 w-3.5" />
            Writer
          </TabsTrigger>
          <TabsTrigger value="humanizer" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            Humanizer
          </TabsTrigger>
          <TabsTrigger value="extractor" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <SearchCode className="h-3.5 w-3.5" />
            Hook Extractor
          </TabsTrigger>
          <TabsTrigger value="planner" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            Planner
          </TabsTrigger>
          <TabsTrigger value="engagement" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <MessageSquareReply className="h-3.5 w-3.5" />
            Engage
          </TabsTrigger>
          <TabsTrigger value="optimizer" className="py-2.5 text-xs md:text-sm font-medium flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5" />
            Optimizer
          </TabsTrigger>
        </TabsList>

        {/* ==========================================================
            TAB: POST WRITER
            ========================================================== */}
        <TabsContent value="writer" className="space-y-4">
          {usage && !usage.allowed ? (
            <UpgradePrompt
              variant="card"
              title="LinkedIn Writer Limit Reached"
              description="You have used both of your free LinkedIn analyses. Upgrade to Pro monthly or Lifetime access to unlock infinite LinkedIn post writers, hook deconstructors, content schedulers, engagement replies, and profile Headline/About builders."
              trigger="limit_reached"
            />
          ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 border border-border bg-card/40">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-primary" />
                  10 Hook Formulas
                </CardTitle>
                <CardDescription>Select a proven 2026 hook template structure</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {FORMULAS_LIST.map((f) => (
                  <button
                    key={f.code}
                    onClick={() => setWriterFormula(f.code)}
                    className={`w-full text-left p-3 rounded-lg border transition text-xs flex flex-col gap-1 ${
                      writerFormula === f.code
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border bg-transparent hover:bg-accent/40 text-muted-foreground"
                    }`}
                  >
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground">{f.code} — {f.name}</span>
                      <Badge variant="secondary" className="text-[9px] px-1 py-0">{f.reach}</Badge>
                    </div>
                    <span className="text-[10px] text-muted-foreground leading-snug">{f.desc}</span>
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 border border-border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <PenSquare className="h-4 w-4 text-primary" />
                  Generate Post Draft
                </CardTitle>
                <CardDescription>Enter details to compose your post with formula {writerFormula}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="writer-topic">Topic *</Label>
                    <Input
                      id="writer-topic"
                      placeholder="e.g. why unit economics beat hyper-growth in 2026"
                      value={writerTopic}
                      onChange={(e) => setWriterTopic(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="writer-audience">Target Audience *</Label>
                    <Input
                      id="writer-audience"
                      placeholder="e.g. tech founders, venture capitalists"
                      value={writerAudience}
                      onChange={(e) => setWriterAudience(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Length Target</Label>
                    <div className="flex bg-muted p-1 rounded-md text-xs font-semibold gap-1">
                      {(["short", "medium", "long"] as const).map((len) => (
                        <button
                          key={len}
                          onClick={() => setWriterLength(len)}
                          className={`flex-1 py-1 rounded text-center capitalize ${
                            writerLength === len
                              ? "bg-card text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {len}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Selected Template</Label>
                    <div className="bg-muted px-3 py-1.5 rounded-md text-xs font-mono text-muted-foreground flex items-center justify-between">
                      <span>{FORMULAS_LIST.find((f) => f.code === writerFormula)?.name}</span>
                      <Badge variant="outline" className="text-[10px] text-primary border-primary bg-primary/5">{writerFormula}</Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="writer-context">Additional Context (Optional)</Label>
                  <Textarea
                    id="writer-context"
                    placeholder="Enter raw bullets, personal failure anecdote, stats, metrics, or rough drafting notes..."
                    rows={4}
                    value={writerContext}
                    onChange={(e) => setWriterContext(e.target.value)}
                  />
                </div>

                <Button onClick={handleWritePost} disabled={writerLoading} className="w-full">
                  {writerLoading ? "Writing with Gemini..." : "Generate LinkedIn Draft"}
                </Button>

                {writerResult && (
                  <div className="mt-6 border border-border rounded-lg bg-muted/20 p-4 space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-xs font-bold text-muted-foreground">Draft Output</span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy("writer-draft", writerResult.postText)}
                        >
                          {copiedField === "writer-draft" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          Copy
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => sendToHumanizer(writerResult.postText)}
                        >
                          <Sparkles className="h-3.5 w-3.5 mr-1" />
                          Send to Humanizer
                        </Button>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap font-mono text-xs text-foreground p-3 border border-border/60 rounded bg-card leading-relaxed">
                      {writerResult.postText}
                    </pre>
                    <div className="text-xs border-t border-border/60 pt-3 text-muted-foreground flex flex-col gap-1">
                      <span className="font-bold flex items-center gap-1"><Lightbulb className="h-3 w-3" /> Formula Match Analysis:</span>
                      <span className="italic leading-snug">{writerResult.analysis}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          )}
        </TabsContent>

        {/* ==========================================================
            TAB: HUMANIZER & AUDIT
            ========================================================== */}
        <TabsContent value="humanizer" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Editor Workspace */}
            <Card className="lg:col-span-7 border border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Draft Review Editor</span>
                  {auditResult && (
                    <Badge
                      className={
                        auditResult.status === "pass"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : auditResult.status === "warning"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }
                    >
                      Audit Score: {auditResult.score}/100 ({auditResult.status.toUpperCase()})
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>Paste your post draft to scrub AI patterns and audit stats</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Textarea
                    placeholder="Paste your LinkedIn post here..."
                    rows={12}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    className="font-mono text-xs leading-relaxed"
                  />
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>Characters: {draftText.length} | Words: {draftText.split(/\s+/).filter(Boolean).length}</span>
                    {auditResult && <span>Emoji Density: {auditResult.emojiDensity} emojis</span>}
                  </div>
                </div>

                <div className="border border-border/80 rounded-lg p-3.5 bg-muted/20 space-y-3">
                  <Label className="text-xs font-bold text-foreground">AI Scrubber Configuration</Label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(["forensic", "strict", "aesthetic", "all"] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setScrubMode(mode)}
                        className={`p-2.5 rounded border text-left flex flex-col gap-1 transition ${
                          scrubMode === mode
                            ? "border-primary bg-primary/10 text-foreground font-bold"
                            : "border-border bg-card hover:bg-accent/40 text-muted-foreground"
                        }`}
                      >
                        <span className="capitalize">{mode}</span>
                        <span className="text-[9px] text-muted-foreground font-normal leading-tight">
                          {mode === "forensic" && "Delete citation tags, updates & cutoffs."}
                          {mode === "strict" && "Remove 'leverage', 'delve', quotes normalization."}
                          {mode === "aesthetic" && "Flatten em dashes, strip passive voice."}
                          {mode === "all" && "Apply all rules. Flat literary edits."}
                        </span>
                      </button>
                    ))}
                  </div>

                  <Button onClick={handleScrub} disabled={!draftText.trim()} className="w-full mt-2">
                    Run Auto-Scrubber & Variator
                  </Button>
                </div>

                {scrubResult && scrubResult.diffs.length > 0 && (
                  <div className="border border-border rounded-lg bg-muted/20 p-4 space-y-3">
                    <span className="text-xs font-bold text-foreground block">Scrubber Diffs & Swaps</span>
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {scrubResult.diffs.map((d, i) => (
                        <div key={i} className="text-xs p-2 border border-border bg-card rounded flex flex-col gap-1">
                          <div className="flex justify-between items-center">
                            <span className="line-through text-rose-400 font-mono pr-2">{d.original || "[Deleted]"}</span>
                            <span className="text-emerald-400 font-mono">{d.replacement || "[Nothing]"}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground leading-snug">{d.reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audit Checklist Dashboard */}
            <Card className="lg:col-span-5 border border-border bg-card/45 max-h-[800px] overflow-y-auto">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-primary" />
                  Algorithm & AI Tells Audit
                </CardTitle>
                <CardDescription>20-Point Checker for optimal distribution</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!auditResult ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-muted-foreground gap-2">
                    <AlertTriangle className="h-8 w-8 text-muted-foreground opacity-40 animate-pulse" />
                    Enter draft text to run live audit diagnostics.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs text-center">
                      <div className="p-3 border border-border bg-card rounded-lg flex flex-col gap-1 justify-center">
                        <span className="text-muted-foreground">Mobile Cutoff</span>
                        <span className={`text-base font-bold ${auditResult.firstLineChars <= 140 ? "text-emerald-400" : "text-amber-400"}`}>
                          {auditResult.firstLineChars} chars
                        </span>
                        <span className="text-[9px] text-muted-foreground">1st line: max 140</span>
                      </div>
                      <div className="p-3 border border-border bg-card rounded-lg flex flex-col gap-1 justify-center">
                        <span className="text-muted-foreground">Length Target</span>
                        <span className={`text-base font-bold ${auditResult.charCount >= 900 && auditResult.charCount <= 1300 ? "text-emerald-400" : "text-amber-400"}`}>
                          {auditResult.charCount} chars
                        </span>
                        <span className="text-[9px] text-muted-foreground">Target: 900-1300</span>
                      </div>
                    </div>

                    <div className="space-y-2 mt-4">
                      {auditResult.checks.map((c) => (
                        <div
                          key={c.id}
                          className={`p-2.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                            c.passed
                              ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-200/90"
                              : c.severity === "fail"
                              ? "bg-rose-500/5 border-rose-500/15 text-rose-200/90"
                              : "bg-amber-500/5 border-amber-500/10 text-amber-200/90"
                          }`}
                        >
                          <span className="mt-0.5">
                            {c.passed ? (
                              <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertTriangle
                                className={`h-4 w-4 shrink-0 ${c.severity === "fail" ? "text-rose-400" : "text-amber-400"}`}
                              />
                            )}
                          </span>
                          <div className="flex-1 flex flex-col gap-0.5">
                            <span className="font-bold flex items-center gap-1.5">
                              {c.label}
                              <Badge variant="outline" className="text-[8px] px-1 py-0 tracking-widest leading-none capitalize">
                                {c.category}
                              </Badge>
                            </span>
                            <span className="text-[10px] text-muted-foreground leading-snug">{c.feedback}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ==========================================================
            TAB: HOOK EXTRACTOR
            ========================================================== */}
        <TabsContent value="extractor" className="space-y-4">
          {usage && !usage.allowed ? (
            <UpgradePrompt
              variant="card"
              title="LinkedIn Hook Extractor Limit Reached"
              description="You have used both of your free LinkedIn analyses. Upgrade to Pro monthly or Lifetime access to unlock infinite LinkedIn post writers, hook deconstructors, content schedulers, engagement replies, and profile Headline/About builders."
              trigger="limit_reached"
            />
          ) : (
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <SearchCode className="h-4 w-4 text-primary" />
                Reverse-Engineer Hook Formula
              </CardTitle>
              <CardDescription>Paste a viral post body. Gemini will extract its structural skeletons and templates.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="extractor-post">Viral Post Content *</Label>
                <Textarea
                  id="extractor-post"
                  placeholder="Paste the text of the post you want to reverse engineer..."
                  rows={8}
                  value={extractorText}
                  onChange={(e) => setExtractorText(e.target.value)}
                />
              </div>

              <Button onClick={handleExtractHook} disabled={extractorLoading} className="w-full">
                {extractorLoading ? "Analyzing post structure..." : "Deconstruct Hook Template"}
              </Button>

              {extractorResult && (
                <div className="mt-6 border border-border rounded-lg bg-muted/20 p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-4 pb-3 border-b border-border">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Formula Name</span>
                      <span className="text-sm font-bold text-foreground">{extractorResult.formulaName}</span>
                    </div>
                    <div className="flex flex-col gap-0.5 text-right">
                      <span className="text-xs text-muted-foreground">Example Usage</span>
                      <span className="text-xs text-muted-foreground italic leading-tight">{extractorResult.exampleUse}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-muted-foreground">Extracted Template Skeleton</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy("extracted-skeleton", extractorResult.skeleton)}
                      >
                        {copiedField === "extracted-skeleton" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy Template
                      </Button>
                    </div>
                    <pre className="whitespace-pre-wrap font-mono text-xs text-foreground p-3 border border-border/60 rounded bg-card leading-relaxed max-h-[300px] overflow-y-auto">
                      {extractorResult.skeleton}
                    </pre>
                  </div>

                  <div className="text-xs text-muted-foreground border-t border-border/60 pt-3 space-y-1">
                    <span className="font-bold text-foreground block">Why it Works (Psychology):</span>
                    <p className="leading-relaxed">{extractorResult.whyItWorks}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </TabsContent>

        {/* ==========================================================
            TAB: PLANNER (7-DAY SCHEDULER)
            ========================================================== */}
        <TabsContent value="planner" className="space-y-4">
          {usage && !usage.allowed ? (
            <UpgradePrompt
              variant="card"
              title="LinkedIn Planner Limit Reached"
              description="You have used both of your free LinkedIn analyses. Upgrade to Pro monthly or Lifetime access to unlock infinite LinkedIn post writers, hook deconstructors, content schedulers, engagement replies, and profile Headline/About builders."
              trigger="limit_reached"
            />
          ) : (
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                7-Day Content Schedule Planner
              </CardTitle>
              <CardDescription>Plan a targeted week of LinkedIn content matching your audience and role</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="planner-role">Your Role *</Label>
                  <Input
                    id="planner-role"
                    placeholder="e.g. AI SaaS Founder, Senior Web Dev"
                    value={plannerRole}
                    onChange={(e) => setPlannerRole(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="planner-audience">Target Audience *</Label>
                  <Input
                    id="planner-audience"
                    placeholder="e.g. VPs of Engineering, Recruiters"
                    value={plannerAudience}
                    onChange={(e) => setPlannerAudience(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="planner-topics">Core Topics (comma separated) *</Label>
                  <Input
                    id="planner-topics"
                    placeholder="e.g. Next.js performance, micro-SaaS, code reviews"
                    value={plannerTopics}
                    onChange={(e) => setPlannerTopics(e.target.value)}
                  />
                </div>
              </div>

              <Button onClick={handleGeneratePlanner} disabled={plannerLoading} className="w-full">
                {plannerLoading ? "Creating 7-Day Roadmap..." : "Schedule B2B Marketing Calendar"}
              </Button>

              {plannerResult && (
                <div className="mt-6 space-y-3">
                  <span className="text-xs font-bold text-muted-foreground block">7-Day Content Planner Roadmap</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {plannerResult.map((day) => {
                      const isExpanded = expandedPlanDay === day.dayNumber;
                      return (
                        <div
                          key={day.dayNumber}
                          className="border border-border/80 rounded-lg bg-card/45 p-4 space-y-3 flex flex-col justify-between hover:border-primary/40 transition"
                        >
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <Badge className="bg-primary/10 text-primary border-primary/20">Day {day.dayNumber}</Badge>
                              <Badge variant="outline" className="text-[10px]">{day.format}</Badge>
                            </div>
                            <h4 className="text-sm font-bold leading-snug">{day.topic}</h4>
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                              <span>Formula: {day.hookFormula}</span>
                              <span>•</span>
                              <span>{day.suggestedTime}</span>
                            </div>
                          </div>

                          <div className="border-t border-border/50 pt-2 flex flex-col gap-2">
                            <button
                              onClick={() => setExpandedPlanDay(isExpanded ? null : day.dayNumber)}
                              className="text-[11px] font-semibold text-primary flex items-center justify-between w-full"
                            >
                              <span>{isExpanded ? "Hide Draft Prompts" : "View Action Prompts"}</span>
                              {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            </button>
                            {isExpanded && (
                              <p className="text-[10px] text-muted-foreground bg-muted/30 p-2 border border-border/50 rounded leading-relaxed whitespace-pre-wrap">
                                {day.draftPrompt}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </TabsContent>

        {/* ==========================================================
            TAB: ENGAGEMENT HELPER
            ========================================================== */}
        <TabsContent value="engagement" className="space-y-4">
          {usage && !usage.allowed ? (
            <UpgradePrompt
              variant="card"
              title="LinkedIn Engage Limit Reached"
              description="You have used both of your free LinkedIn analyses. Upgrade to Pro monthly or Lifetime access to unlock infinite LinkedIn post writers, hook deconstructors, content schedulers, engagement replies, and profile Headline/About builders."
              trigger="limit_reached"
            />
          ) : (
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquareReply className="h-4 w-4 text-primary" />
                Dynamic Comments & Reply drafts
              </CardTitle>
              <CardDescription>Generate high-signal, non-generic comments and replies to keep comment threading active.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Relationship Target</Label>
                  <div className="flex bg-muted p-1 rounded-md text-xs font-semibold gap-1">
                    <button
                      onClick={() => setEngRelation("author-reply")}
                      className={`flex-1 py-1.5 rounded text-center capitalize ${
                        engRelation === "author-reply"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Author Reply (to a comment)
                    </button>
                    <button
                      onClick={() => setEngRelation("viewer-comment")}
                      className={`flex-1 py-1.5 rounded text-center capitalize ${
                        engRelation === "viewer-comment"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Viewer Comment (to another post)
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="eng-post">Original Post Description / Topic (Context)</Label>
                  <Input
                    id="eng-post"
                    placeholder="e.g. why early hires are crucial / my post context..."
                    value={engPostContext}
                    onChange={(e) => setEngPostContext(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="eng-text">Target Comment / Post Text to Reply to *</Label>
                <Textarea
                  id="eng-text"
                  placeholder="Paste the comment you want to reply to, or the post body you want to comment on..."
                  rows={4}
                  value={engText}
                  onChange={(e) => setEngText(e.target.value)}
                />
              </div>

              <Button onClick={handleGenerateEngagement} disabled={engLoading} className="w-full">
                {engLoading ? "Drafting engaging reply..." : "Generate Thread Engagement Reply"}
              </Button>

              {engResult && (
                <div className="mt-6 border border-border rounded-lg bg-muted/20 p-5 space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-muted-foreground">Draft Reply</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy("engagement-reply", engResult.commentText)}
                      >
                        {copiedField === "engagement-reply" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy Draft
                      </Button>
                    </div>
                    <div className="whitespace-pre-wrap font-mono text-xs text-foreground p-3 border border-border/60 rounded bg-card leading-relaxed">
                      {engResult.commentText}
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground border-t border-border/60 pt-3 space-y-1">
                    <span className="font-bold text-foreground block">Engagement Logic:</span>
                    <p className="leading-relaxed">{engResult.reasoning}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </TabsContent>

        {/* ==========================================================
            TAB: PROFILE OPTIMIZER (LEGACY IMPLEMENTATION PORT)
            ========================================================== */}
        <TabsContent value="optimizer" className="space-y-4">
          {usage && !usage.allowed ? (
            <UpgradePrompt
              variant="card"
              title="LinkedIn Profile Optimizer Limit Reached"
              description="You have used both of your free LinkedIn analyses. Upgrade to Pro monthly or Lifetime access to unlock infinite LinkedIn post writers, hook deconstructors, content schedulers, engagement replies, and profile Headline/About builders."
              trigger="limit_reached"
            />
          ) : (
          <Card className="border border-border">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-primary" />
                Profile Optimizer (Headline & About sections)
              </CardTitle>
              <CardDescription>
                Paste your current LinkedIn Profile details. Gemini will construct keyword-rich Headlines and About sections.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!profileResult && !profileError && !profileLoading && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="profile-textarea">Your Current Profile Text</Label>
                    <Textarea
                      id="profile-textarea"
                      placeholder="Paste your current LinkedIn headline, about section, experiences, and tools here..."
                      value={profileText}
                      onChange={(e) => setProfileText(e.target.value)}
                      rows={8}
                    />
                    <p className="text-xs text-muted-foreground">
                      Include past titles, tools, specific results, and company names for best indexing keyword recommendations.
                    </p>
                  </div>
                  <Button onClick={handleOptimizeProfile} disabled={!profileText.trim()} className="w-full">
                    Optimize Profile
                  </Button>
                </div>
              )}

              {profileLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-muted-foreground gap-3 animate-pulse">
                  <RotateCcw className="h-8 w-8 text-primary animate-spin" />
                  Optimizing your LinkedIn profile structure...
                </div>
              )}

              {profileError && (
                <div className="p-4 border border-rose-500/25 bg-rose-500/5 text-rose-200/90 text-xs rounded-lg flex items-center justify-between">
                  <span>{profileError}</span>
                  <Button variant="outline" size="sm" onClick={handleOptimizeProfile}>Retry</Button>
                </div>
              )}

              {profileResult && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-muted-foreground">Optimized Results</span>
                    <Button variant="outline" size="sm" onClick={() => { setProfileResult(null); setProfileError(null); }}>
                      Optimize Another Profile
                    </Button>
                  </div>

                  {/* Headline */}
                  <Card className="border border-border/80 bg-card/45">
                    <CardHeader className="py-3 flex flex-row items-center justify-between border-b border-border/50">
                      <CardTitle className="text-sm font-bold">Optimized Headline</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy("profile-headline", profileResult.headline)}>
                        {copiedField === "profile-headline" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </CardHeader>
                    <CardContent className="py-4">
                      <p className="text-xs font-mono bg-muted/40 p-3 rounded border border-border/60 text-foreground leading-relaxed">
                        {profileResult.headline}
                      </p>
                    </CardContent>
                  </Card>

                  {/* About */}
                  <Card className="border border-border/80 bg-card/45">
                    <CardHeader className="py-3 flex flex-row items-center justify-between border-b border-border/50">
                      <CardTitle className="text-sm font-bold">Optimized About Section</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy("profile-about", profileResult.about)}>
                        {copiedField === "profile-about" ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </CardHeader>
                    <CardContent className="py-4">
                      <div className="whitespace-pre-wrap text-xs font-mono bg-muted/40 p-3 rounded border border-border/60 text-foreground leading-relaxed">
                        {profileResult.about}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recommended Skills */}
                  <Card className="border border-border/80 bg-card/45">
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm font-bold">Recommended Keyword Indexing Skills</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-1.5">
                        {profileResult.recommendedSkills.map((s, i) => (
                          <Badge key={i} variant="secondary" className="text-[10px] px-2 py-0.5">{s}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Optimized Experience */}
                  {profileResult.optimizedExperience && profileResult.optimizedExperience.length > 0 && (
                    <Card className="border border-border/80 bg-card/45">
                      <CardHeader className="py-3">
                        <CardTitle className="text-sm font-bold">Experience Bullets Optimizations</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {profileResult.optimizedExperience.map((exp, i) => (
                          <div key={i} className="space-y-2 border-b border-border/40 pb-3 last:border-b-0 last:pb-0">
                            <div className="flex items-center gap-1.5">
                              <Badge className="bg-primary/10 text-primary hover:bg-primary/15 border-transparent text-[9px] px-1 py-0">{exp.company}</Badge>
                              <span className="text-xs font-bold">{exp.title}</span>
                            </div>
                            <div className="grid gap-3 md:grid-cols-2 text-xs">
                              <div className="p-2 border border-border/60 bg-muted/20 rounded">
                                <span className="text-[9px] text-muted-foreground block mb-1">Original:</span>
                                <span className="leading-relaxed">{exp.original}</span>
                              </div>
                              <div className="p-2 border border-emerald-500/10 bg-emerald-500/5 rounded">
                                <span className="text-[9px] text-emerald-400 block mb-1">Optimized:</span>
                                <span className="leading-relaxed">{exp.optimized}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {/* Tips */}
                  <Card className="border border-border/80 bg-card/45">
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm font-bold">Improvement Action Tips</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-xs text-muted-foreground">
                        {profileResult.improvementTips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="h-4 w-4 bg-primary/10 text-primary flex items-center justify-center rounded-full text-[9px] font-bold shrink-0 mt-0.5">{i+1}</span>
                            <span className="leading-relaxed">{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
