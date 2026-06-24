"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, Loader2, ArrowRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { toast } from "@/components/ui/sonner";
import { uploadResume, analyzeResume, listResumes } from "@/actions/resume";
import type { Resume } from "@/types";
import { formatDate } from "@/lib/utils";

export default function ResumePage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load resumes on mount
  const loadResumes = useCallback(async () => {
    const data = await listResumes();
    setResumes(data);
    setLoaded(true);
  }, []);

  // Auto-load on first render
  if (!loaded) {
    loadResumes();
    // Prevent double-trigger
    void null; // intentional — loadResumes sets loaded=true via state
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const result = await uploadResume(fd);
    setUploading(false);

    if (result.success) {
      toast.success("Resume uploaded!");
      setLoaded(false); // trigger reload
      // Immediately start analysis
      handleAnalyze(result.resumeId);
    } else {
      toast.error(result.error);
    }

    // Reset input
    e.target.value = "";
  }

  async function handleAnalyze(resumeId: string) {
    setAnalyzing(resumeId);
    const result = await analyzeResume(resumeId);
    setAnalyzing(null);

    if (result.success) {
      toast.success("Analysis complete!");
      router.push(`/resume/${result.analysisId}`);
    } else {
      toast.error(result.error);
    }
  }

  if (!loaded) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold">Resume Analyzer</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="skeleton h-32" />
          <div className="skeleton h-32" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Resume Analyzer</h1>
        <p className="text-sm text-muted-foreground">
          Upload a PDF resume to get ATS scoring, keyword analysis, and actionable feedback.
        </p>
      </div>

      {/* Upload area */}
      <label
        htmlFor="resume-upload"
        className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card/40 px-6 py-10 transition-colors hover:border-primary/50 hover:bg-primary/5"
      >
        {uploading ? (
          <>
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Uploading…</p>
          </>
        ) : (
          <>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Upload className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Drop your resume PDF here, or click to browse
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              PDF only · Max 5 MB
            </p>
          </>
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

      {/* Resume list */}
      {resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resumes yet"
          description="Upload your first resume above to get started."
        />
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Your Resumes ({resumes.length})
          </h2>
          {resumes.map((r) => (
            <Card key={r.id} className="transition-colors hover:border-primary/30">
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                    <FileText className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {r.file_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(r.created_at)}
                      {r.file_size && (
                        <span> · {(r.file_size / 1024).toFixed(0)} KB</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {analyzing === r.id ? (
                    <Button disabled size="sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing…
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => handleAnalyze(r.id)}>
                      Analyze
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
