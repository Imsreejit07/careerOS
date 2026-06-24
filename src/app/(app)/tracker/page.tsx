"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, ExternalLink, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  createApplication,
  updateApplicationStatus,
  deleteApplication,
  listApplications,
} from "@/actions/tracker";
import type { Application, ApplicationStatus } from "@/types";
import { APPLICATION_STATUSES } from "@/types";
import { formatDate, timeAgo } from "@/lib/utils";

const STATUS_CONFIG: Record<
  ApplicationStatus,
  { color: string; bg: string }
> = {
  saved: { color: "text-muted-foreground", bg: "bg-muted/40" },
  applied: { color: "text-blue-400", bg: "bg-blue-500/10" },
  oa: { color: "text-amber-400", bg: "bg-amber-500/10" },
  interview: { color: "text-violet-400", bg: "bg-violet-500/10" },
  offer: { color: "text-emerald-400", bg: "bg-emerald-500/10" },
  rejected: { color: "text-rose-400", bg: "bg-rose-500/10" },
};

export default function TrackerPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  async function load() {
    const data = await listApplications();
    setApplications(data);
    setLoaded(true);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAdding(true);
    const fd = new FormData(e.currentTarget);
    const result = await createApplication(fd);
    setAdding(false);
    if (result.success) {
      toast.success("Application added!");
      setDialogOpen(false);
      load();
      (e.target as HTMLFormElement).reset();
    } else {
      toast.error(result.error);
    }
  }

  async function handleStatusChange(id: string, status: ApplicationStatus) {
    await updateApplicationStatus(id, status);
    load();
  }

  async function handleDelete(id: string) {
    await deleteApplication(id);
    toast.success("Removed.");
    load();
  }

  // Group by status
  const grouped = APPLICATION_STATUSES.map(({ value, label }) => ({
    status: value,
    label,
    items: applications.filter((a) => a.status === value),
    config: STATUS_CONFIG[value],
  }));

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Application Tracker</h1>
          <p className="text-sm text-muted-foreground">
            Track every job application from saved to offer.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              Add Application
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Application</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" name="company" placeholder="Google" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Input id="role" name="role" placeholder="Software Engineer" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="url">Job URL (optional)</Label>
                <Input id="url" name="url" placeholder="https://…" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea id="notes" name="notes" placeholder="Referred by…" rows={3} />
              </div>
              <Button type="submit" className="w-full" disabled={adding}>
                {adding ? "Adding…" : "Add Application"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!loaded ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-40" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No applications tracked"
          description="Start tracking your job applications here."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" />
              Add your first application
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {grouped.map((col) => (
            <div key={col.status} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${col.config.bg} ${col.config.color}`}
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    {col.label}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {col.items.length}
                </span>
              </div>

              <div className="space-y-2">
                {col.items.map((app) => (
                  <Card key={app.id} className="group">
                    <CardContent className="p-3">
                      <div className="mb-2">
                        <p className="text-sm font-medium text-foreground">
                          {app.role}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {app.company}
                        </p>
                      </div>
                      {app.url && (
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener"
                          className="mb-2 flex items-center gap-1 text-xs text-primary"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Job posting
                        </a>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">
                          {timeAgo(app.updated_at)}
                        </span>
                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          {APPLICATION_STATUSES.filter(
                            (s) => s.value !== col.status
                          ).map((s) => (
                            <button
                              key={s.value}
                              title={`Move to ${s.label}`}
                              onClick={() =>
                                handleStatusChange(app.id, s.value)
                              }
                              className={`rounded px-1 py-0.5 text-[10px] ${STATUS_CONFIG[s.value].color} hover:bg-accent`}
                            >
                              {s.label.slice(0, 3)}
                            </button>
                          ))}
                          <button
                            onClick={() => handleDelete(app.id)}
                            className="rounded px-1 py-0.5 text-[10px] text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
