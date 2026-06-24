"use client";

import { useState } from "react";
import { GraduationCap, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import { Badge } from "@/components/ui/badge";
import { runAnalysis } from "@/actions/analyze";
import { cn } from "@/lib/utils";
import type { InterviewPrepResult } from "@/types";

function AccordionItem({
  question,
  children,
  defaultOpen = false,
}: {
  question: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-border bg-card/40">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between p-4 text-left text-sm font-medium text-foreground transition-colors hover:bg-accent/50"
      >
        <span>{question}</span>
        {open ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>
      {open && <div className="border-t border-border px-4 py-3 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export default function InterviewPrepPage() {
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InterviewPrepResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const res = await runAnalysis({
      type: "interview_prep",
      jobDescription: jobDescription.trim(),
    });
    setLoading(false);
    if (res.success) {
      setResult(res.result as InterviewPrepResult);
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Interview Prep</h1>
        <p className="text-sm text-muted-foreground">
          Get role-specific questions, STAR examples, and preparation tips.
        </p>
      </div>

      {!result && !error && !loading && (
        <Card className="glass">
          <CardContent className="space-y-4 p-6">
            <div className="space-y-2">
              <Label htmlFor="jd">Job Description</Label>
              <Textarea
                id="jd"
                placeholder="Paste the job description you're preparing for…"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                rows={8}
              />
            </div>
            <Button onClick={handleGenerate} disabled={!jobDescription.trim()}>
              <GraduationCap className="h-4 w-4" />
              Generate Prep Kit
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <LoadingSkeleton label="Building your interview kit…" />}
      {error && <ErrorState message={error} onRetry={handleGenerate} />}

      {result && (
        <div className="space-y-4">
          <Tabs defaultValue="technical">
            <TabsList>
              <TabsTrigger value="technical">Technical ({result.technicalQuestions.length})</TabsTrigger>
              <TabsTrigger value="behavioral">Behavioral ({result.behavioralQuestions.length})</TabsTrigger>
              <TabsTrigger value="star">STAR ({result.starExamples.length})</TabsTrigger>
              <TabsTrigger value="tips">Tips</TabsTrigger>
            </TabsList>

            <TabsContent value="technical">
              <div className="space-y-2">
                {result.technicalQuestions.map((q, i) => (
                  <AccordionItem key={i} question={q.question} defaultOpen={i === 0}>
                    {q.guidance}
                  </AccordionItem>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="behavioral">
              <div className="space-y-2">
                {result.behavioralQuestions.map((q, i) => (
                  <AccordionItem key={i} question={q.question} defaultOpen={i === 0}>
                    {q.guidance}
                  </AccordionItem>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="star">
              <div className="space-y-4">
                {result.starExamples.map((s, i) => (
                  <Card key={i}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">{s.question}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div>
                        <Badge variant="secondary" className="text-[10px]">Situation</Badge>
                        <p className="mt-1 text-sm text-muted-foreground">{s.situation}</p>
                      </div>
                      <div>
                        <Badge variant="secondary" className="text-[10px]">Task</Badge>
                        <p className="mt-1 text-sm text-muted-foreground">{s.task}</p>
                      </div>
                      <div>
                        <Badge variant="default" className="text-[10px]">Action</Badge>
                        <p className="mt-1 text-sm text-foreground/90">{s.action}</p>
                      </div>
                      <div>
                        <Badge variant="success" className="text-[10px]">Result</Badge>
                        <p className="mt-1 text-sm text-foreground/90">{s.result}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="tips">
              <Card>
                <CardContent className="p-5">
                  <ul className="space-y-2">
                    {result.preparationTips.map((tip, i) => (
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
            </TabsContent>
          </Tabs>

          <UpgradePrompt trigger="after_interview_prep" />
          <Button variant="outline" onClick={() => { setResult(null); setError(null); }}>
            Prepare for another role
          </Button>
        </div>
      )}
    </div>
  );
}
