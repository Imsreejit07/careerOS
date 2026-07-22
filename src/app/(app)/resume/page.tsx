"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  FileText,
  Loader2,
  ArrowRight,
  Trash2,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { uploadResume, analyzeResume, listResumes, deleteResume, savePastedResume } from "@/actions/resume";
import { getToolUsage } from "@/actions/analyze";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import type { Resume, UsageCheck } from "@/types";
import { formatDate } from "@/lib/utils";

const PROCESSING_STEPS = [
  { id: 1, text: "Uploading document to secure cloud storage..." },
  { id: 2, text: "Extracting metadata and layout structures..." },
  { id: 3, text: "Cross-referencing ATS compatibility benchmarks..." },
  { id: 4, text: "Compiling AI recommendations and keyword maps..." },
];

export default function ResumePage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [activeStep, setActiveStep] = useState(1);

  // Copy paste support
  const [uploadMode, setUploadMode] = useState<"file" | "paste">("file");
  const [pastedText, setPastedText] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [savingPaste, setSavingPaste] = useState(false);
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("resume_analysis");
    setUsage(res);
  }, []);

  // Load resumes and usage
  const loadResumes = useCallback(async () => {
    const [data, usageData] = await Promise.all([
      listResumes(),
      getToolUsage("resume_analysis"),
    ]);
    setResumes(data);
    setUsage(usageData);
    setLoaded(true);
  }, []);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  // Simulate step counting for premium loader feel
  useEffect(() => {
    if (!analyzing) return;
    const interval = setInterval(() => {
      setActiveStep((prev) => {
        if (prev < 4) return prev + 1;
        return prev;
      });
    }, 1800);
    return () => clearInterval(interval);
  }, [analyzing]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const result = await uploadResume(fd);
    setUploading(false);

    if (result.success) {
      toast.success("Resume uploaded successfully!");
      setLoaded(false);
      await loadResumes();
      // Auto trigger analysis
      handleAnalyze(result.resumeId);
    } else {
      toast.error(result.error);
    }

    e.target.value = "";
  }

  async function handlePasteSubmit() {
    if (!pastedText || pastedText.trim().length < 50) {
      toast.error("Text too short. Please paste a complete resume.");
      return;
    }
    setSavingPaste(true);
    const title = pasteTitle.trim() || "Pasted Resume.txt";
    const result = await savePastedResume(pastedText, title);
    setSavingPaste(false);

    if (result.success) {
      toast.success("Resume saved successfully!");
      setPastedText("");
      setPasteTitle("");
      setUploadMode("file");
      setLoaded(false);
      await loadResumes();
      // Auto trigger analysis
      handleAnalyze(result.resumeId);
    } else {
      toast.error(result.error);
    }
  }

  async function handleAnalyze(resumeId: string) {
    setAnalyzing(resumeId);
    setActiveStep(1);
    const result = await analyzeResume(resumeId);
    setAnalyzing(null);

    if (result.success) {
      toast.success("Resume analysis complete!");
      router.push(`/resume/${result.analysisId}`);
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete(resumeId: string) {
    const success = await deleteResume(resumeId);
    if (success) {
      toast.success("Resume deleted");
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
    } else {
      toast.error("Failed to delete resume");
    }
  }

  if (!loaded) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <h1 className="text-xl font-bold font-display text-white">Resume Analyzer</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-32 premium-glass" />
          <div className="skeleton h-32 premium-glass" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 animate-fade-in text-neutral-200 px-1">
      {/* Title & Eyebrow */}
      <div>
        <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
          ATS COMPATIBILITY ENGINE
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-white font-display mt-2">
          Resume Diagnostics
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Perform high-fidelity ATS optimizations and compile recruiter scorecards.
        </p>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="resume analyses" />}

      {/* Main Upload / Processing State Interface */}
      <AnimatePresence mode="wait">
        {analyzing ? (
          <motion.div
            key="analyzing-console"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="premium-glass luxury-border rounded-2xl p-8 bg-white/[0.01] shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Sparkles className="h-44 w-44 text-[#5ed29c] animate-pulse" />
            </div>

            <div className="flex flex-col items-center justify-center text-center space-y-6">
              <Loader2 className="h-10 w-10 animate-spin text-[#5ed29c]" />
              <div>
                <h3 className="text-base font-bold text-white">Executing Resume Diagnostics</h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Synthesizing and indexing keywords using Gemini AI models.
                </p>
              </div>

              {/* Progress Stepper Log */}
              <div className="w-full max-w-md bg-black/40 border border-white/5 rounded-xl p-4 text-left font-mono space-y-3.5">
                {PROCESSING_STEPS.map((step) => {
                  const isDone = activeStep > step.id;
                  const isActive = activeStep === step.id;
                  return (
                    <div
                      key={step.id}
                      className={`text-[10.5px] flex items-center gap-2.5 transition-colors ${
                        isDone
                          ? "text-[#5ed29c]"
                          : isActive
                            ? "text-white font-bold"
                            : "text-neutral-600"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#5ed29c]" />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-neutral-300" />
                      ) : (
                        <div className="h-3.5 w-3.5 shrink-0 border border-neutral-700 rounded-full flex items-center justify-center text-[7px]">
                          {step.id}
                        </div>
                      )}
                      <span>{step.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {usage && !usage.allowed ? (
              <UpgradePrompt
                variant="card"
                title="Resume Analyzer Limit Reached"
                description="You have used both of your free resume scans. Upgrade to Pro monthly or Lifetime access to unlock infinite resume diagnostics, scorecards, and tailored recommendations."
                trigger="limit_reached"
              />
            ) : (
              <>
                {/* Tabs for Upload Mode */}
                <div className="flex border-b border-white/5 pb-0">
              <button
                type="button"
                onClick={() => setUploadMode("file")}
                className={`pb-2.5 text-xs font-bold tracking-wider uppercase border-b-2 px-4 transition-all ${
                  uploadMode === "file"
                    ? "border-[#5ed29c] text-white"
                    : "border-transparent text-neutral-400 hover:text-white"
                }`}
              >
                Upload PDF
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("paste")}
                className={`pb-2.5 text-xs font-bold tracking-wider uppercase border-b-2 px-4 transition-all ${
                  uploadMode === "paste"
                    ? "border-[#5ed29c] text-white"
                    : "border-transparent text-neutral-400 hover:text-white"
                }`}
              >
                Paste Text
              </button>
            </div>

            {uploadMode === "file" ? (
              <label
                htmlFor="resume-upload"
                className="group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.01] hover:bg-white/[0.02] hover:border-[#5ed29c]/40 px-6 py-12 transition-all duration-300 premium-glass luxury-border shadow-xl"
              >
                {uploading ? (
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
                    <p className="text-xs text-neutral-300 font-medium">Uploading and reading file...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.02] border border-white/[0.06] group-hover:scale-105 transition-transform duration-300">
                      <Upload className="h-5 w-5 text-[#5ed29c]" />
                    </div>
                    <div className="text-center space-y-1">
                      <p className="text-sm font-semibold text-white">
                        Drop your resume PDF here, or <span className="text-[#5ed29c] hover:underline">browse</span>
                      </p>
                      <p className="text-[10px] text-neutral-500">
                        Supports PDF formats · Maximum size limit 5 MB
                      </p>
                    </div>
                  </div>
                )}
                <input
                  id="resume-upload"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleUpload}
                  className="sr-only"
                  disabled={uploading}
                />
              </label>
            ) : (
              <div className="space-y-4 p-5 rounded-2xl border border-white/10 bg-white/[0.01] premium-glass luxury-border shadow-xl">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase">Document Title (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. My Software Engineer Resume.txt"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-600 focus:border-[#5ed29c]/40 focus:outline-none transition"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase">Resume Content (Markdown or Text)</label>
                  <textarea
                    rows={8}
                    placeholder="Paste the full text content of your resume here..."
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    className="w-full bg-black/40 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-600 focus:border-[#5ed29c]/40 focus:outline-none transition resize-none font-mono"
                  />
                </div>
                <Button
                  onClick={handlePasteSubmit}
                  disabled={savingPaste}
                  className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.2)]"
                >
                  {savingPaste ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Save and Analyze Resume
                </Button>
              </div>
            )}
            </>
            )}

            {/* List of existing resumes */}
            <div className="space-y-3.5">
              <h2 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                YOUR RESUME ARCHIVE ({resumes.length})
              </h2>

              {resumes.length === 0 ? (
                <Card className="premium-glass bg-white/[0.01] border-none rounded-xl p-8 flex flex-col items-center justify-center text-center">
                  <FileText className="h-8 w-8 text-neutral-500 mb-2" />
                  <p className="text-xs font-semibold text-neutral-400">No resumes stored in archive</p>
                  <p className="text-[10px] text-neutral-500 mt-0.5">Upload a document above to run index analysis.</p>
                </Card>
              ) : (
                <div className="grid gap-3">
                  {resumes.map((r) => (
                    <Card
                      key={r.id}
                      className="premium-glass luxury-border border-none bg-white/[0.01] hover:bg-white/[0.02] transition-colors rounded-xl overflow-hidden"
                    >
                      <CardContent className="flex items-center justify-between p-4.5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.02] border border-white/[0.06]">
                            <FileText className="h-5 w-5 text-neutral-300" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{r.file_name}</p>
                            <p className="text-[10px] text-neutral-400 mt-1">
                              {formatDate(r.created_at)}
                              {r.file_size && (
                                <span> · {(r.file_size / 1024).toFixed(0)} KB</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            className="bg-white/5 hover:bg-white/10 text-white text-xs border border-white/10"
                            onClick={() => handleAnalyze(r.id)}
                          >
                            Analyze <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-neutral-500 hover:text-red-400 hover:bg-red-500/10"
                            onClick={() => handleDelete(r.id)}
                            title="Delete resume"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
