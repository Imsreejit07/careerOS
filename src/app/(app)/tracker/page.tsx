"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  ExternalLink,
  CheckSquare,
  Square,
  Users,
  Mail,
  UserPlus,
  Clipboard,
  Calendar,
  Clock,
  BarChart3,
  TrendingUp,
  CheckCircle2,
  Search,
  Download,
  Activity,
  Kanban,
  ListTodo,
  PlusCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import {
  createApplication,
  updateApplicationStatus,
  updateApplicationNotes,
  deleteApplication,
  listApplications,
} from "@/actions/tracker";
import type { Application, ApplicationStatus } from "@/types";
import { APPLICATION_STATUSES } from "@/types";
import { cn, formatDate, timeAgo } from "@/lib/utils";

const STATUS_CONFIG: Record<
  ApplicationStatus,
  { color: string; bg: string; border: string }
> = {
  saved: { color: "text-muted-foreground", bg: "bg-muted/40", border: "border-muted/30" },
  applied: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
  oa: { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  interview: { color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20" },
  offer: { color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  rejected: { color: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
};

interface TaskItem {
  id: string;
  title: string;
  done: boolean;
}

interface ContactItem {
  name: string;
  role: string;
  email: string;
}

interface StructuredNotes {
  text: string;
  tasks: TaskItem[];
  contacts: ContactItem[];
}

export default function TrackerPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  // Detail Modal states (for Board & List clicks)
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [contacts, setContacts] = useState<ContactItem[]>([]);

  // Task/Contact inline additions
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newContactName, setNewContactName] = useState("");
  const [newContactRole, setNewContactRole] = useState("");
  const [newContactEmail, setNewContactEmail] = useState("");

  // Standalone Tasks view inputs
  const [standaloneTaskTitle, setStandaloneTaskTitle] = useState("");
  const [standaloneLinkedAppId, setStandaloneLinkedAppId] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState<"all" | "pending" | "completed">("all");

  // Table filter options
  const [tableSearch, setTableSearch] = useState("");
  const [tableStatusFilter, setTableStatusFilter] = useState<string>("all");
  const [tablePage, setTablePage] = useState(1);
  const itemsPerPage = 8;

  async function load() {
    const data = await listApplications();
    setApplications(data);
    setLoaded(true);
  }

  useEffect(() => {
    load();
  }, []);

  // Sync selectedApp local states when opened
  useEffect(() => {
    if (selectedApp) {
      try {
        const obj = JSON.parse(selectedApp.notes || "");
        if (obj && typeof obj === "object" && ("text" in obj || "tasks" in obj)) {
          setNoteText(obj.text || "");
          setTasks(obj.tasks || []);
          setContacts(obj.contacts || []);
          return;
        }
      } catch {
        // Fallback for legacy plain text notes
      }
      setNoteText(selectedApp.notes || "");
      setTasks([]);
      setContacts([]);
    }
  }, [selectedApp]);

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
    const previous = applications;
    setApplications((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, updated_at: new Date().toISOString() } : a))
    );
    const success = await updateApplicationStatus(id, status);
    if (success) {
      toast.success("Status updated!");
    } else {
      setApplications(previous);
      toast.error("Failed to update status.");
    }
  }

  async function handleDelete(id: string) {
    const previous = applications;
    setApplications((prev) => prev.filter((a) => a.id !== id));
    const success = await deleteApplication(id);
    if (success) {
      toast.success("Application removed.");
    } else {
      setApplications(previous);
      toast.error("Failed to remove application.");
    }
  }

  async function handleSaveDetails() {
    if (!selectedApp) return;

    const payload: StructuredNotes = {
      text: noteText,
      tasks,
      contacts,
    };

    const success = await updateApplicationNotes(selectedApp.id, JSON.stringify(payload));
    if (success) {
      toast.success("Changes saved!");
      setDetailsOpen(false);
      load();
    } else {
      toast.error("Failed to save changes.");
    }
  }

  // ============================================================================
  // CHECKS & CONTACTS UPDATERS
  // ============================================================================
  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    const item: TaskItem = {
      id: Date.now().toString(),
      title: newTaskTitle.trim(),
      done: false,
    };
    setTasks([...tasks, item]);
    setNewTaskTitle("");
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const addContact = () => {
    if (!newContactName.trim()) return;
    const item: ContactItem = {
      name: newContactName.trim(),
      role: newContactRole.trim(),
      email: newContactEmail.trim(),
    };
    setContacts([...contacts, item]);
    setNewContactName("");
    setNewContactRole("");
    setNewContactEmail("");
  };

  const removeContact = (name: string) => {
    setContacts(contacts.filter((c) => c.name !== name));
  };

  // ============================================================================
  // STANDALONE TASK MANAGER ACTIONS
  // ============================================================================
  // Aggregates all tasks
  const getAllTasks = () => {
    const list: { task: TaskItem; app: Application }[] = [];
    applications.forEach((app) => {
      try {
        const obj = JSON.parse(app.notes || "");
        if (obj && Array.isArray(obj.tasks)) {
          obj.tasks.forEach((t: TaskItem) => {
            list.push({ task: t, app });
          });
        }
      } catch {}
    });
    return list;
  };

  const handleToggleStandaloneTask = async (taskId: string, app: Application) => {
    try {
      const obj = JSON.parse(app.notes || "");
      if (obj && Array.isArray(obj.tasks)) {
        const updatedTasks = obj.tasks.map((t: TaskItem) =>
          t.id === taskId ? { ...t, done: !t.done } : t
        );
        const payload: StructuredNotes = {
          text: obj.text || "",
          tasks: updatedTasks,
          contacts: obj.contacts || [],
        };
        const success = await updateApplicationNotes(app.id, JSON.stringify(payload));
        if (success) {
          load();
        }
      }
    } catch {}
  };

  const handleAddStandaloneTask = async () => {
    if (!standaloneTaskTitle.trim() || !standaloneLinkedAppId) {
      toast.error("Provide a task title and select an application.");
      return;
    }
    const app = applications.find((a) => a.id === standaloneLinkedAppId);
    if (!app) return;

    let text = "";
    let existingTasks: TaskItem[] = [];
    let existingContacts: ContactItem[] = [];

    try {
      const obj = JSON.parse(app.notes || "");
      if (obj && typeof obj === "object") {
        text = obj.text || "";
        existingTasks = obj.tasks || [];
        existingContacts = obj.contacts || [];
      }
    } catch {
      text = app.notes || "";
    }

    const newTask: TaskItem = {
      id: Date.now().toString(),
      title: standaloneTaskTitle.trim(),
      done: false,
    };

    const payload: StructuredNotes = {
      text,
      tasks: [...existingTasks, newTask],
      contacts: existingContacts,
    };

    const success = await updateApplicationNotes(app.id, JSON.stringify(payload));
    if (success) {
      toast.success("Task added and linked!");
      setStandaloneTaskTitle("");
      load();
    }
  };

  const handleDeleteStandaloneTask = async (taskId: string, app: Application) => {
    try {
      const obj = JSON.parse(app.notes || "");
      if (obj && Array.isArray(obj.tasks)) {
        const updatedTasks = obj.tasks.filter((t: TaskItem) => t.id !== taskId);
        const payload: StructuredNotes = {
          text: obj.text || "",
          tasks: updatedTasks,
          contacts: obj.contacts || [],
        };
        const success = await updateApplicationNotes(app.id, JSON.stringify(payload));
        if (success) {
          toast.success("Task deleted.");
          load();
        }
      }
    } catch {}
  };

  // ============================================================================
  // CENTRAL CONTACTS LIST ACTIONS
  // ============================================================================
  const getAllContacts = () => {
    const list: { contact: ContactItem; app: Application }[] = [];
    applications.forEach((app) => {
      try {
        const obj = JSON.parse(app.notes || "");
        if (obj && Array.isArray(obj.contacts)) {
          obj.contacts.forEach((c: ContactItem) => {
            list.push({ contact: c, app });
          });
        }
      } catch {}
    });
    return list;
  };

  // ============================================================================
  // CLIENT-SIDE CSV EXPORT
  // ============================================================================
  const handleExportCsv = () => {
    const headers = ["Company", "Role", "Status", "URL", "Notes", "Applied At", "Created At"];
    const rows = applications.map((app) => {
      let notesText = app.notes || "";
      try {
        const obj = JSON.parse(app.notes || "");
        if (obj && typeof obj === "object" && "text" in obj) {
          notesText = obj.text || "";
        }
      } catch {}
      return [
        `"${app.company.replace(/"/g, '""')}"`,
        `"${app.role.replace(/"/g, '""')}"`,
        `"${app.status}"`,
        `"${(app.url || "").replace(/"/g, '""')}"`,
        `"${notesText.replace(/"/g, '""')}"`,
        `"${app.applied_at || ""}"`,
        `"${app.created_at}"`,
      ];
    });
    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `proxima_orbit_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ============================================================================
  // DASHBOARD DATA CALCULATORS & HEATMAP
  // ============================================================================
  const getWeeklyStats = () => {
    const today = new Date();
    const weeksData = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date();
      start.setDate(today.getDate() - (i + 1) * 7);
      const end = new Date();
      end.setDate(today.getDate() - i * 7);

      const count = applications.filter((app) => {
        const created = new Date(app.created_at);
        return created >= start && created < end;
      }).length;

      const label = i === 0 ? "This Wk" : `${i} wk ago`;
      weeksData.push({ label, count });
    }
    return weeksData;
  };

  const getHeatmapData = () => {
    const today = new Date();
    const days: { date: Date; count: number; dateString: string }[] = [];
    // 371 days ensures 53 complete weeks
    for (let i = 370; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateString = d.toISOString().split("T")[0];

      let count = 0;
      applications.forEach((app) => {
        const createdDate = app.created_at.split("T")[0];
        const updatedDate = app.updated_at.split("T")[0];
        if (createdDate === dateString) count++;
        if (updatedDate === dateString && createdDate !== updatedDate) count++;
      });

      days.push({ date: d, count, dateString });
    }
    return days;
  };

  // Group columns by columns (week)
  const heatmapDays = getHeatmapData();
  const weeks: typeof heatmapDays[] = [];
  for (let i = 0; i < heatmapDays.length; i += 7) {
    weeks.push(heatmapDays.slice(i, i + 7));
  }

  // General counts
  const totalApps = applications.length;
  const interviewsCount = applications.filter((a) => a.status === "interview").length;
  const offersCount = applications.filter((a) => a.status === "offer").length;
  const progressCount = applications.filter((a) =>
    ["oa", "interview", "offer"].includes(a.status)
  ).length;
  const successRate = totalApps > 0 ? Math.round((progressCount / totalApps) * 100) : 0;

  // Kanban setup
  const groupedKanban = APPLICATION_STATUSES.map(({ value, label }) => ({
    status: value,
    label,
    items: applications.filter((a) => a.status === value),
    config: STATUS_CONFIG[value],
  }));

  // Filtering for table
  const filteredApps = applications.filter((app) => {
    const matchesSearch =
      app.company.toLowerCase().includes(tableSearch.toLowerCase()) ||
      app.role.toLowerCase().includes(tableSearch.toLowerCase());
    const matchesStatus = tableStatusFilter === "all" || app.status === tableStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const pageCount = Math.ceil(filteredApps.length / itemsPerPage) || 1;
  const paginatedApps = filteredApps.slice(
    (tablePage - 1) * itemsPerPage,
    tablePage * itemsPerPage
  );

  return (
    <div className="animate-fade-in text-foreground space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-white/[0.06] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white font-display">
            Orbit Pipeline
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Track stages, manage follow-up tasks, organize hiring contacts, and export CSV logs.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" variant="outline" className="border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.06] whitespace-nowrap" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1.5" />
            Export CSV
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold whitespace-nowrap">
                <Plus className="h-4 w-4 mr-1.5" />
                Add Application
              </Button>
            </DialogTrigger>
            <DialogContent className="glass border-border">
              <DialogHeader>
                <DialogTitle>New Job Application</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <Input id="company" name="company" placeholder="e.g. Google" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role / Job Title</Label>
                    <Input id="role" name="role" placeholder="e.g. Frontend Engineer" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="url">Job Posting URL</Label>
                  <Input id="url" name="url" placeholder="https://careers.google.com/jobs/..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Initial Notes</Label>
                  <Textarea id="notes" name="notes" placeholder="Referred by teammate, target salary ranges..." rows={3} />
                </div>
                <Button type="submit" className="w-full" disabled={adding}>
                  {adding ? "Adding details..." : "Add to Tracker"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {!loaded ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
          <div className="skeleton h-80 w-full" />
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No applications tracked yet"
          description="Build momentum by saving target postings, tracking interview stages, and logging hiring contacts."
          action={
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1.5" />
              Add your first target role
            </Button>
          }
        />
      ) : (
        <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList className="bg-card/50 border border-border/60">
            <TabsTrigger value="dashboard" className="text-xs flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="board" className="text-xs flex items-center gap-1.5">
              <Kanban className="h-3.5 w-3.5" /> Board (Kanban)
            </TabsTrigger>
            <TabsTrigger value="list" className="text-xs flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> List Table
            </TabsTrigger>
            <TabsTrigger value="tasks" className="text-xs flex items-center gap-1.5">
              <ListTodo className="h-3.5 w-3.5" /> Central Tasks
            </TabsTrigger>
            <TabsTrigger value="contacts" className="text-xs flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Contacts
            </TabsTrigger>
          </TabsList>

          {/* ==========================================================================
              DASHBOARD TAB
              ========================================================================== */}
          <TabsContent value="dashboard" className="space-y-6 animate-fade-in outline-none">
            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border border-white/[0.08] bg-[#0c1311]">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-400">Applications</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{totalApps}</p>
                  </div>
                  <div className="h-10 w-10 bg-sky-500/10 border border-sky-500/15 rounded-lg flex items-center justify-center text-sky-400">
                    <Clipboard className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-white/[0.08] bg-[#0c1311]">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-400">Progress rate</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{successRate}%</p>
                  </div>
                  <div className="h-10 w-10 bg-[#5ed29c]/10 border border-[#5ed29c]/15 rounded-lg flex items-center justify-center text-[#5ed29c]">
                    <TrendingUp className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-white/[0.08] bg-[#0c1311]">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-400">Active interviews</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{interviewsCount}</p>
                  </div>
                  <div className="h-10 w-10 bg-indigo-500/10 border border-indigo-500/15 rounded-lg flex items-center justify-center text-indigo-400">
                    <Clock className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-white/[0.08] bg-[#0c1311]">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-neutral-400">Offers received</p>
                    <p className="font-mono text-2xl font-semibold text-white tabular-nums">{offersCount}</p>
                  </div>
                  <div className="h-10 w-10 bg-amber-500/10 border border-amber-500/15 rounded-lg flex items-center justify-center text-amber-400">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Graphs / Stats distribution */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    Weekly Applications Trend
                  </CardTitle>
                  <CardDescription className="text-xs">Applications created over the last 6 weeks.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 flex gap-4 items-end justify-between h-48">
                  {(() => {
                    const weeksData = getWeeklyStats();
                    const maxCount = Math.max(...weeksData.map((w) => w.count), 1);
                    return weeksData.map((w, idx) => {
                      const pct = Math.max(12, Math.round((w.count / maxCount) * 100));
                      return (
                        <div key={idx} className="flex flex-col items-center gap-2 flex-1 group">
                          <div className="w-full flex-1 flex items-end justify-center h-28 bg-slate-950/20 rounded-md overflow-hidden relative border border-border/10">
                            <div
                              className="w-full bg-gradient-to-t from-primary/60 to-primary rounded-t-sm transition-all duration-500 hover:opacity-85"
                              style={{ height: `${pct}%` }}
                            />
                            <span className="absolute top-2 text-[10px] font-bold text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                              {w.count}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-semibold">{w.label}</span>
                        </div>
                      );
                    });
                  })()}
                </CardContent>
              </Card>

              <Card className="glass">
                <CardHeader>
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-primary" />
                    Status Distribution
                  </CardTitle>
                  <CardDescription className="text-xs">Breakdown of applications across pipeline stages.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  {APPLICATION_STATUSES.map(({ value, label }) => {
                    const count = applications.filter((a) => a.status === value).length;
                    const pct = totalApps > 0 ? Math.round((count / totalApps) * 100) : 0;
                    const config = STATUS_CONFIG[value];
                    return (
                      <div key={value} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="flex items-center gap-1.5 text-foreground/80">
                            <span className={cn("h-1.5 w-1.5 rounded-full bg-current", config.color)} />
                            {label}
                          </span>
                          <span className="text-muted-foreground">{count} ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full bg-slate-900/40 rounded-full overflow-hidden border border-border/10">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500", config.color.replace("text-", "bg-"))}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>

            {/* Contribution Calendar Heatmap */}
            <Card className="glass">
              <CardHeader className="pb-2 border-b border-border/30">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" />
                  Activity Stream Heatmap
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Your daily volume of application creation and metadata changes over the past year.
                </p>
              </CardHeader>
              <CardContent className="p-4 overflow-x-auto">
                <div className="min-w-[650px] flex gap-[3px]">
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-[3px] flex-shrink-0">
                      {week.map((day, dIdx) => (
                        <div
                          key={dIdx}
                          title={`${day.dateString}: ${day.count} activities`}
                          className={cn(
                            "w-[11px] h-[11px] rounded-[1.5px] transition-colors duration-200 cursor-help border border-black/10",
                            day.count === 0 && "bg-slate-950/20 hover:bg-slate-800/40",
                            day.count === 1 && "bg-blue-500/30 hover:bg-blue-500/45",
                            day.count === 2 && "bg-blue-500/60 hover:bg-blue-500/75",
                            day.count >= 3 && "bg-blue-400 hover:bg-blue-300"
                          )}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-3 font-semibold px-1">
                  <span>365 Days Ago</span>
                  <div className="flex items-center gap-1">
                    <span>Less</span>
                    <span className="w-2.5 h-2.5 rounded-[1.5px] bg-slate-950/20 border border-black/10" />
                    <span className="w-2.5 h-2.5 rounded-[1.5px] bg-blue-500/30 border border-black/10" />
                    <span className="w-2.5 h-2.5 rounded-[1.5px] bg-blue-500/60 border border-black/10" />
                    <span className="w-2.5 h-2.5 rounded-[1.5px] bg-blue-400 border border-black/10" />
                    <span>More</span>
                  </div>
                  <span>Today</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==========================================================================
              BOARD (KANBAN) TAB
              ========================================================================== */}
          <TabsContent value="board" className="space-y-4 animate-fade-in outline-none">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {groupedKanban.map((col) => (
                <div key={col.status} className="space-y-2">
                  <div className="flex items-center justify-between px-1 bg-card/45 py-1.5 rounded-lg border border-border/20">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("h-1.5 w-1.5 rounded-full bg-current", col.config.color)} />
                      <span className="text-[11px] font-bold text-foreground/80 uppercase tracking-wider">{col.label}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-bold px-1.5 h-4 bg-slate-950/40">
                      {col.items.length}
                    </Badge>
                  </div>

                  <div className="space-y-2 min-h-[350px] bg-slate-950/20 rounded-lg p-2 border border-border/20">
                    {col.items.map((app) => {
                      let tCount = 0;
                      let dCount = 0;
                      try {
                        const obj = JSON.parse(app.notes || "");
                        if (obj && Array.isArray(obj.tasks)) {
                          tCount = obj.tasks.length;
                          dCount = obj.tasks.filter((tk: TaskItem) => tk.done).length;
                        }
                      } catch {}

                      return (
                        <Card
                          key={app.id}
                          className="group cursor-pointer hover:border-primary/50 transition-colors bg-card/60"
                          onClick={() => {
                            setSelectedApp(app);
                            setDetailsOpen(true);
                          }}
                        >
                          <CardContent className="p-3 space-y-2">
                            <div>
                              <p className="text-xs font-bold text-foreground leading-tight">{app.role}</p>
                              <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">{app.company}</p>
                            </div>
                            {app.url && (
                              <a
                                href={app.url}
                                target="_blank"
                                rel="noopener"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[9px] text-primary hover:underline"
                              >
                                <ExternalLink className="h-2.5 w-2.5" /> Post Link
                              </a>
                            )}
                            {tCount > 0 && (
                              <div className="text-[9px] text-sky-400 font-semibold bg-sky-950/30 border border-sky-900/40 px-1.5 py-0.5 rounded w-fit">
                                Checklist: {dCount}/{tCount} done
                              </div>
                            )}
                            <div className="flex items-center justify-between pt-1.5 border-t border-border/20">
                              <span className="text-[9px] text-muted-foreground font-semibold">{timeAgo(app.updated_at)}</span>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                {APPLICATION_STATUSES.filter((s) => s.value !== col.status).slice(0, 2).map((s) => (
                                  <button
                                    key={s.value}
                                    title={`Move to ${s.label}`}
                                    onClick={() => handleStatusChange(app.id, s.value)}
                                    className={cn("rounded px-1 py-0.5 text-[9px] hover:bg-slate-900", STATUS_CONFIG[s.value].color)}
                                  >
                                    {s.label.slice(0, 3)}
                                  </button>
                                ))}
                                <button
                                  onClick={() => handleDelete(app.id)}
                                  className="rounded p-0.5 text-rose-400 hover:bg-rose-500/10 ml-0.5"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* ==========================================================================
              LIST VIEW TAB
              ========================================================================== */}
          <TabsContent value="list" className="space-y-4 animate-fade-in outline-none">
            <Card className="glass border-border">
              <CardHeader className="pb-3 border-b border-border/30 flex-row justify-between items-center flex-wrap gap-4">
                <div>
                  <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                    <Search className="h-4 w-4 text-primary" /> Filter & Search List
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Company, Role..."
                      value={tableSearch}
                      onChange={(e) => {
                        setTableSearch(e.target.value);
                        setTablePage(1);
                      }}
                      className="pl-7 h-8 text-xs bg-background/40 w-44"
                    />
                  </div>
                  <select
                    value={tableStatusFilter}
                    onChange={(e) => {
                      setTableStatusFilter(e.target.value);
                      setTablePage(1);
                    }}
                    className="h-8 rounded bg-background border border-border text-xs text-foreground px-2 outline-none"
                  >
                    <option value="all">All Stages</option>
                    {APPLICATION_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>{st.label}</option>
                    ))}
                  </select>
                  {(tableSearch || tableStatusFilter !== "all") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setTableSearch("");
                        setTableStatusFilter("all");
                        setTablePage(1);
                      }}
                      className="h-8 text-xs px-2"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-muted/10 border-b border-border/30 text-muted-foreground font-semibold uppercase tracking-wider">
                        <th className="p-3">Company</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Pipeline Stage</th>
                        <th className="p-3">URL</th>
                        <th className="p-3">Applied</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedApps.map((app) => (
                        <tr
                          key={app.id}
                          className="border-b border-border/30 hover:bg-muted/5 transition-colors cursor-pointer"
                          onClick={() => {
                            setSelectedApp(app);
                            setDetailsOpen(true);
                          }}
                        >
                          <td className="p-3 font-semibold text-foreground">{app.company}</td>
                          <td className="p-3">{app.role}</td>
                          <td className="p-3">
                            <Badge className={cn("text-[9px] font-bold uppercase", STATUS_CONFIG[app.status].bg, STATUS_CONFIG[app.status].color, "border", STATUS_CONFIG[app.status].border)}>
                              {app.status}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {app.url ? (
                              <a
                                href={app.url}
                                target="_blank"
                                rel="noopener"
                                onClick={(e) => e.stopPropagation()}
                                className="text-primary hover:underline inline-flex items-center gap-1"
                              >
                                <ExternalLink className="h-3 w-3" /> Job Link
                              </a>
                            ) : (
                              <span className="text-muted-foreground italic">—</span>
                            )}
                          </td>
                          <td className="p-3 text-muted-foreground">
                            {app.applied_at ? formatDate(app.applied_at) : <span className="italic">—</span>}
                          </td>
                          <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-end gap-1.5">
                              <select
                                value={app.status}
                                onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                                className="bg-background border border-border text-[10px] rounded h-6 px-1 outline-none text-foreground"
                              >
                                {APPLICATION_STATUSES.map((s) => (
                                  <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                              </select>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDelete(app.id)}
                                className="h-6 w-6 text-rose-400 hover:text-rose-500 hover:bg-rose-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {paginatedApps.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-muted-foreground italic">
                            No applications match the search filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination footer */}
                {pageCount > 1 && (
                  <div className="p-3 border-t border-border/30 flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Showing {(tablePage - 1) * itemsPerPage + 1} - {Math.min(tablePage * itemsPerPage, filteredApps.length)} of {filteredApps.length}</span>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={tablePage === 1}
                        onClick={() => setTablePage((p) => p - 1)}
                        className="h-7 text-[10px]"
                      >
                        Prev
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={tablePage === pageCount}
                        onClick={() => setTablePage((p) => p + 1)}
                        className="h-7 text-[10px]"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==========================================================================
              CENTRAL TASKS PLANNER TAB
              ========================================================================== */}
          <TabsContent value="tasks" className="space-y-4 animate-fade-in outline-none">
            <div className="grid gap-6 md:grid-cols-3">
              {/* Add Standalone Task Sidebar */}
              <div className="md:col-span-1 space-y-4">
                <Card className="glass border-border">
                  <CardHeader className="pb-3 border-b border-border/30">
                    <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                      <PlusCircle className="h-4 w-4 text-primary" /> Create Search Task
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="task-title">Task Action Item</Label>
                      <Input
                        id="task-title"
                        placeholder="e.g. Follow up on LinkedIn, complete OA test..."
                        value={standaloneTaskTitle}
                        onChange={(e) => setStandaloneTaskTitle(e.target.value)}
                        className="text-xs bg-background/40"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="task-job">Link to Job Application</Label>
                      <select
                        id="task-job"
                        value={standaloneLinkedAppId}
                        onChange={(e) => setStandaloneLinkedAppId(e.target.value)}
                        className="w-full bg-background border border-border p-2.5 rounded-lg text-xs text-foreground outline-none"
                      >
                        <option value="">— Select Linked Posting —</option>
                        {applications.map((app) => (
                          <option key={app.id} value={app.id}>
                            {app.company} — {app.role}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button onClick={handleAddStandaloneTask} className="w-full text-xs">
                      <Plus className="h-4 w-4 mr-1.5" />
                      Add to Checklist
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Tasks List */}
              <div className="md:col-span-2 space-y-3">
                <Card className="glass border-border">
                  <CardHeader className="pb-3 border-b border-border/30 flex-row justify-between items-center flex-wrap gap-4">
                    <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                      <ListTodo className="h-4 w-4 text-primary" /> Standing Task Checklist
                    </CardTitle>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={taskStatusFilter === "all" ? "default" : "outline"}
                        onClick={() => setTaskStatusFilter("all")}
                        className="h-7 text-[10px]"
                      >
                        All
                      </Button>
                      <Button
                        size="sm"
                        variant={taskStatusFilter === "pending" ? "default" : "outline"}
                        onClick={() => setTaskStatusFilter("pending")}
                        className="h-7 text-[10px]"
                      >
                        Pending
                      </Button>
                      <Button
                        size="sm"
                        variant={taskStatusFilter === "completed" ? "default" : "outline"}
                        onClick={() => setTaskStatusFilter("completed")}
                        className="h-7 text-[10px]"
                      >
                        Completed
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 space-y-2">
                    {(() => {
                      const allTasks = getAllTasks();
                      const filteredTasks = allTasks.filter(({ task }) => {
                        if (taskStatusFilter === "pending") return !task.done;
                        if (taskStatusFilter === "completed") return task.done;
                        return true;
                      });

                      if (filteredTasks.length === 0) {
                        return (
                          <div className="text-center py-6 text-muted-foreground italic text-xs">
                            No tasks found in checklist matching this state.
                          </div>
                        );
                      }

                      return filteredTasks.map(({ task, app }) => (
                        <div
                          key={task.id}
                          onClick={() => handleToggleStandaloneTask(task.id, app)}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-lg border cursor-pointer select-none transition-colors text-xs",
                            task.done
                              ? "bg-emerald-500/5 border-emerald-500/20 text-muted-foreground line-through"
                              : "bg-background/40 border-border hover:bg-accent/40"
                          )}
                        >
                          <div className="flex items-center gap-2.5">
                            {task.done ? (
                              <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="h-4 w-4 text-muted-foreground shrink-0" />
                            )}
                            <div>
                              <p className="font-semibold text-foreground/90">{task.title}</p>
                              <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                                {app.company} — {app.role}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteStandaloneTask(task.id, app);
                            }}
                            className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 h-7 w-7"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ));
                    })()}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* ==========================================================================
              CONTACTS TAB
              ========================================================================== */}
          <TabsContent value="contacts" className="space-y-4 animate-fade-in outline-none">
            <Card className="glass border-border">
              <CardHeader className="pb-3 border-b border-border/30">
                <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" /> Central Hiring Directory
                </CardTitle>
                <CardDescription className="text-xs">
                  Aggregated index of recruiter contacts, managers, and referrals across saved job applications.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-muted/10 border-b border-border/30 text-muted-foreground font-semibold uppercase tracking-wider">
                        <th className="p-3">Contact Name</th>
                        <th className="p-3">Hiring Role / Title</th>
                        <th className="p-3">Email Details</th>
                        <th className="p-3">Linked Job Application</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const allContacts = getAllContacts();
                        if (allContacts.length === 0) {
                          return (
                            <tr>
                              <td colSpan={5} className="p-6 text-center text-muted-foreground italic">
                                No contacts listed. Add hiring contacts within a job application card.
                              </td>
                            </tr>
                          );
                        }

                        return allContacts.map(({ contact, app }, idx) => (
                          <tr
                            key={idx}
                            className="border-b border-border/30 hover:bg-muted/5 transition-colors cursor-pointer"
                            onClick={() => {
                              setSelectedApp(app);
                              setDetailsOpen(true);
                            }}
                          >
                            <td className="p-3 font-semibold text-foreground">{contact.name}</td>
                            <td className="p-3">
                              {contact.role ? contact.role : <span className="text-muted-foreground italic">Recruiter</span>}
                            </td>
                            <td className="p-3">
                              {contact.email ? (
                                <a
                                  href={`mailto:${contact.email}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-primary hover:underline inline-flex items-center gap-1 font-mono"
                                >
                                  <Mail className="h-3 w-3 mr-1" /> {contact.email}
                                </a>
                              ) : (
                                <span className="text-muted-foreground italic">—</span>
                              )}
                            </td>
                            <td className="p-3 font-medium">
                              {app.company} — {app.role}
                            </td>
                            <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  try {
                                    const obj = JSON.parse(app.notes || "");
                                    if (obj && Array.isArray(obj.contacts)) {
                                      const updated = obj.contacts.filter((c: ContactItem) => c.name !== contact.name);
                                      const payload: StructuredNotes = {
                                        text: obj.text || "",
                                        tasks: obj.tasks || [],
                                        contacts: updated,
                                      };
                                      const success = await updateApplicationNotes(app.id, JSON.stringify(payload));
                                      if (success) {
                                        toast.success("Contact removed.");
                                        load();
                                      }
                                    }
                                  } catch {}
                                }}
                                className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 h-6 w-6"
                              >
                                &times;
                              </Button>
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* ============================================================================
          JOB DETAILS DRAWER MODAL
          ============================================================================ */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="glass border-border max-w-lg md:max-w-2xl text-foreground outline-none">
          <DialogHeader className="border-b border-border/40 pb-3">
            <DialogTitle className="text-lg font-bold flex items-center justify-between">
              <div>
                <span className="text-gradient font-bold">{selectedApp?.role}</span>
                <span className="text-sm font-medium text-muted-foreground block">{selectedApp?.company}</span>
              </div>
              <Badge variant="secondary" className="mr-6 text-[10px] uppercase tracking-wider">
                {selectedApp?.status}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          {selectedApp && (
            <div className="grid gap-4 md:grid-cols-2 pt-2">
              {/* Left Side: General Notes & Contacts */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">General Notes</Label>
                  <Textarea
                    placeholder="Enter customized application notes..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={6}
                    className="text-sm bg-background/40"
                  />
                </div>

                {/* Contacts Section */}
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    Hiring Contacts ({contacts.length})
                  </Label>

                  {/* Add contact */}
                  <div className="space-y-1.5 p-2 bg-slate-950/20 rounded-lg border border-border/40">
                    <Input
                      placeholder="Contact Name"
                      value={newContactName}
                      onChange={(e) => setNewContactName(e.target.value)}
                      className="h-8 text-xs bg-background/50"
                    />
                    <div className="grid gap-1 grid-cols-2">
                      <Input
                        placeholder="Title (e.g. Lead, HR)"
                        value={newContactRole}
                        onChange={(e) => setNewContactRole(e.target.value)}
                        className="h-8 text-xs bg-background/50"
                      />
                      <Input
                        placeholder="Recruiter Email"
                        value={newContactEmail}
                        onChange={(e) => setNewContactEmail(e.target.value)}
                        className="h-8 text-xs bg-background/50"
                      />
                    </div>
                    <Button size="sm" onClick={addContact} className="w-full text-[10px] h-7">
                      <UserPlus className="h-3 w-3 mr-1" /> Add Contact
                    </Button>
                  </div>

                  {/* Contacts list */}
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {contacts.map((c, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-background/30 border border-border text-xs">
                        <div>
                          <strong className="text-foreground">{c.name}</strong>
                          {c.role && <span className="text-muted-foreground block text-[10px]">{c.role}</span>}
                          {c.email && (
                            <span className="text-primary flex items-center gap-1 text-[10px] mt-0.5 font-mono">
                              <Mail className="h-2.5 w-2.5" /> {c.email}
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeContact(c.name)}
                          className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 h-6 w-6"
                        >
                          &times;
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Side: Tasks Checklist */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Clipboard className="h-4 w-4" />
                    Interactive Checklist ({tasks.filter((t) => t.done).length}/{tasks.length})
                  </Label>

                  {/* Add Task input */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add checklist item..."
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTask();
                        }
                      }}
                      className="h-8 text-xs bg-background/40"
                    />
                    <Button size="sm" onClick={addTask} className="h-8 text-xs">
                      Add
                    </Button>
                  </div>

                  {/* Tasks Checklist list */}
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                    {tasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => toggleTask(t.id)}
                        className={cn(
                          "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer select-none transition-colors text-xs",
                          t.done
                            ? "bg-emerald-500/5 border-emerald-500/20 text-muted-foreground line-through"
                            : "bg-background/30 border-border hover:bg-accent/40"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          {t.done ? (
                            <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-muted-foreground shrink-0" />
                          )}
                          <span className="leading-snug">{t.title}</span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTask(t.id);
                          }}
                          className="text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 h-6 w-6 shrink-0"
                        >
                          &times;
                        </Button>
                      </div>
                    ))}
                    {tasks.length === 0 && (
                      <p className="text-xs text-muted-foreground italic text-center py-4">No tasks added to checklist yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-border/40 pt-3 flex justify-end gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => setDetailsOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveDetails}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
