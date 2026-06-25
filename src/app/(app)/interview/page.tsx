"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  GraduationCap,
  Loader2,
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  Upload,
  Cpu,
  Network,
  BookOpen,
  Zap,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  FileCode,
  Sparkles,
  RefreshCw,
  Search,
  Clock,
  Plus,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { runAnalysis, getUserResumes, getToolUsage } from "@/actions/analyze";
import { UsageBanner } from "@/components/dashboard/usage-banner";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import {
  evaluateSpeechAction,
  solveCodingImageAction,
  simulateSystemDesignAction,
  generateResumeQuestionsAction,
  transcribeAudioAction,
} from "@/actions/interview";
import { cn, formatDate } from "@/lib/utils";
import type { InterviewPrepResult, Resume, UsageCheck } from "@/types";
import type {
  SpeechAnalysisParsed,
  CodingOcrSolverParsed,
  SystemDesignSimulationParsed,
  CVQuestResumeQuestionsParsed,
} from "@/lib/ai/schemas";

interface SystemDesignNode {
  id: string;
  type: string;
  name: string;
  target: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: (event: SpeechRecognitionEventInstance) => void;
  onerror: (event: SpeechRecognitionErrorInstance) => void;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventInstance {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorInstance {
  error: string;
}

interface WindowWithSpeech {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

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
    <div className={cn(
      "rounded-xl border transition-all duration-300 overflow-hidden premium-glass",
      open ? "border-[#5ed29c]/20 bg-white/[0.02] shadow-lg shadow-[#5ed29c]/5" : "border-white/5 bg-white/[0.01]"
    )}>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex w-full items-center justify-between py-5 px-6 text-left text-sm font-semibold leading-relaxed transition duration-300",
          open ? "text-[#5ed29c] bg-[#5ed29c]/[0.02]" : "text-white/90 hover:bg-white/[0.02]"
        )}
      >
        <span className="pr-6">{question}</span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-neutral-400" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
        )}
      </button>
      {open && (
        <div className="border-t border-white/5 px-6 pb-6 pt-4 text-[13px] text-neutral-300 leading-relaxed bg-black/35">
          <div className="border-l-2 border-[#5ed29c]/30 pl-4">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}

const FLASHCARDS = [
  {
    category: "DevOps",
    question: "What is GitOps and how does it relate to Kubernetes?",
    answer:
      "GitOps is a CD methodology where Git is used as the single source of truth for declarative infrastructure and applications. In Kubernetes, operators like ArgoCD or Flux poll a Git repository. If the Git state differs from the cluster state, they automatically apply configurations (kubectl apply) to reconcile differences.",
  },
  {
    category: "DevOps",
    question: "Explain the difference between a Blue/Green deployment and a Canary deployment.",
    answer:
      "Blue/Green runs two identical production environments (Blue and Green). Traffic goes to Blue. Deploy new code to Green, verify, then route router traffic to Green. Canary rolls out the update to a small subset of servers or users (e.g. 5% traffic), monitors logs and error rates, and expands traffic gradually if healthy.",
  },
  {
    category: "DevOps",
    question: "What is the three-way handshake in TCP?",
    answer:
      "The TCP three-way handshake establishes a reliable connection: \n1. SYN: Client sends SYN segment to server to request connection. \n2. SYN-ACK: Server acknowledges client with ACK and requests connection back with SYN. \n3. ACK: Client sends ACK segment acknowledging the server's SYN. Connection is established.",
  },
  {
    category: "DevOps",
    question: "What is an Ingress Controller in Kubernetes, and how does it differ from a NodePort service?",
    answer:
      "NodePort opens a specific port on all nodes to route traffic directly to a service. An Ingress Controller is a specialized LoadBalancer/Reverse-Proxy (like Nginx) that routes HTTP/HTTPS traffic to internal cluster services based on path or host rules, handling SSL termination and path rewriting centrally.",
  },
  {
    category: "DevOps",
    question: "Explain the difference between horizontal and vertical scaling.",
    answer:
      "Horizontal scaling (scaling out) adds more machine instances to your resource pool (e.g. running 5 pods instead of 2). Vertical scaling (scaling up) adds more power (CPU, RAM) to an existing single instance. Horizontal scaling is preferred for high-availability and elastic scaling, but requires stateless application architecture.",
  },
  {
    category: "Algorithms",
    question: "Describe how the sliding window algorithmic pattern works.",
    answer:
      "The sliding window pattern converts nested loops (O(n²)) into a single loop (O(n)) by maintaining a window that expands and contracts as it traverses an array. It is highly optimized for finding contiguous subarrays, substring problems, or running statistics over fixed/variable window limits.",
  },
  {
    category: "Algorithms",
    question: "How does the 'Two Pointers' algorithmic pattern differ from 'Sliding Window'?",
    answer:
      "Two Pointers typically processes elements from both ends toward the middle (like reversing an array or checking palindromes) or moves at different speeds (slow/fast pointers for cycle detection). Sliding Window maintains a sub-segment window (fixed or dynamic size) moving in one direction to find contiguous matches.",
  },
  {
    category: "Algorithms",
    question: "Explain the time and space complexity of Quick Sort.",
    answer:
      "Average time complexity is O(N log N) when pivots split array evenly. Worst-case is O(N²) if pivots are chosen poorly (e.g. sorted arrays with first/last element pivot). Space complexity is O(log N) due to recursive call stack memory.",
  },
  {
    category: "Algorithms",
    question: "What is a Trie (Prefix Tree) data structure, and what is its main use case?",
    answer:
      "A Trie is a tree-like search tree node structure where keys are strings. Each path represents character sequences. Its main use case is prefix searching, auto-complete suggestions, and spell-checking, offering O(L) lookup times where L is the search string length.",
  },
  {
    category: "System Design",
    question: "What is consistent hashing and why is it used in caching?",
    answer:
      "Consistent hashing distributes keys across a ring of servers. When a node is added or removed, it minimizes remapping (only O(K/N) keys move). In distributed caching (like Memcached), this avoids mass cache invalidation during node scale-up or failover.",
  },
  {
    category: "System Design",
    question: "Explain the CAP Theorem and its trade-offs in distributed systems.",
    answer:
      "CAP theorem states that a distributed system can guarantee at most two out of three: Consistency (every read receives most recent write), Availability (every request receives non-error response), and Partition Tolerance (system operates despite node communication drops). In a network partition, you must choose CP or AP.",
  },
  {
    category: "System Design",
    question: "What is a Content Delivery Network (CDN), and how does it optimize content delivery?",
    answer:
      "A CDN is a distributed network of edge servers (PoPs) that cache static/dynamic content closer to users geographical locations. This optimizes delivery by reducing physical latency, terminating SSL handshakes closer to client, and offloading origin server traffic.",
  },
  {
    category: "System Design",
    question: "Explain the difference between SQL (Relational) and NoSQL (Document/Key-Value) databases.",
    answer:
      "SQL databases are table-based with strict, predefined schemas, supporting ACID transactions and complex joins (best for financial/structured data). NoSQL databases are schema-less (JSON, key-value, graph) and scale horizontally easily, trading strict consistency for write throughput (best for unstructured/high-velocity data).",
  },
  {
    category: "System Design",
    question: "What is database sharding and how does it work?",
    answer:
      "Sharding is a database partitioning method that breaks a single large logical database into multiple physical databases (shards) across different servers. Data is distributed based on a shard key (e.g. hash of user_id), allowing database systems to scale writes and reads horizontally.",
  },
  {
    category: "Database",
    question: "What is database normalization and what are 1NF, 2NF, and 3NF?",
    answer:
      "Normalization structures database relations to minimize redundancy and dependency: \n1NF: All attributes are atomic (no repeating groups). \n2NF: Meets 1NF and removes partial key dependencies (attributes must depend on entire primary key). \n3NF: Meets 2NF and removes transitive dependencies (non-key fields must not depend on other non-key fields).",
  },
  {
    category: "Database",
    question: "Explain the purpose of database indexes and their cost.",
    answer:
      "Indexes (typically B-Trees or Hash indexes) speed up query read times (O(log N) instead of O(N) full-table scans) by sorting referenced columns. The cost is slower writes (INSERT/UPDATE/DELETE must write to indexes too) and additional physical disk space.",
  },
  {
    category: "Security",
    question: "What is Cross-Site Scripting (XSS) and how do you prevent it?",
    answer:
      "XSS occurs when malicious scripts are injected into trusted websites and executed in user browsers. Prevention: Escape/sanitize user inputs, implement a Content Security Policy (CSP), use HTTPOnly flags on authentication cookies, and leverage modern frameworks (like React) that auto-escape rendering text.",
  },
  {
    category: "Security",
    question: "Explain the difference between Symmetric and Asymmetric Encryption.",
    answer:
      "Symmetric encryption uses the same single secret key to both encrypt and decrypt data (fast, best for bulk data). Asymmetric encryption uses a public key to encrypt and a matching private key to decrypt (secure key exchange, used in SSL/TLS handshakes, but computationally slower).",
  },
  {
    category: "Frontend",
    question: "Explain React's Virtual DOM and how reconciliation works.",
    answer:
      "The Virtual DOM is an in-memory lightweight representation of the real DOM. When state changes, React renders a new virtual tree, computes the difference (diffing algorithm) between the new tree and the old tree, and batch-updates ONLY the changed nodes in the real DOM (Reconciliation).",
  },
  {
    category: "Frontend",
    question: "What is the difference between client-side rendering (CSR) and server-side rendering (SSR)?",
    answer:
      "CSR compiles and renders the page layout in the user's browser using JavaScript (faster subsequent page navigation, heavier initial bundle load). SSR renders the raw HTML on the server for each request, delivering pre-rendered layouts immediately (best for SEO and faster First Contentful Paint).",
  },
];

interface MockScenario {
  id: string;
  category: string;
  title: string;
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  duration: string;
  competencies: string[];
}

const MOCK_SCENARIOS: MockScenario[] = [
  {
    id: "production-bottleneck",
    category: "Technical",
    title: "Production Bottleneck",
    question: "Tell me about a time you resolved a major production bottleneck.",
    difficulty: "Medium",
    duration: "2-3 min",
    competencies: ["Troubleshooting", "Performance Tuning", "Root Cause Isolation"]
  },
  {
    id: "tech-disagreement",
    category: "Conflict",
    title: "Technical Disagreement",
    question: "Describe a scenario where you disagreed with a colleague's technical design. How did you align?",
    difficulty: "Medium",
    duration: "2-3 min",
    competencies: ["Collaboration", "Technical Alignment", "Empathy & Communication"]
  },
  {
    id: "why-join-us",
    category: "Personal",
    title: "Why Join Us?",
    question: "Why do you want to join our engineering team, and how do you organize your work?",
    difficulty: "Easy",
    duration: "1-2 min",
    competencies: ["Motivation", "Time Management", "Work Standards"]
  },
  {
    id: "project-failure",
    category: "Failure",
    title: "Project Failure & Pivot",
    question: "Tell me about a project that failed. What did you learn and how did you pivot?",
    difficulty: "Hard",
    duration: "2-3 min",
    competencies: ["Resilience", "Retrospectives", "Adaptability"]
  },
  {
    id: "scaling-challenge",
    category: "Technical",
    title: "10x Scaling Challenge",
    question: "Explain a situation where you had to design or refactor a system to handle 10x growth.",
    difficulty: "Hard",
    duration: "3-4 min",
    competencies: ["System Architecture", "High Scalability", "Capacity Planning"]
  },
  {
    id: "aggressive-deadline",
    category: "Leadership",
    title: "Aggressive Deadline",
    question: "Describe a time you were faced with an aggressive deadline. What trade-offs did you make to deliver?",
    difficulty: "Medium",
    duration: "2-3 min",
    competencies: ["Prioritization", "Risk Management", "Pragmatic Delivery"]
  },
  {
    id: "critical-outage",
    category: "Technical",
    title: "Critical Outage Response",
    question: "Tell me about a time you had to handle a critical customer-escalation or outage under high pressure.",
    difficulty: "Hard",
    duration: "3-4 min",
    competencies: ["Incident Response", "Stakeholder Communication", "SLA Protection"]
  },
  {
    id: "adopting-new-tech",
    category: "Leadership",
    title: "Adopting New Tech",
    question: "Explain how you convinced your team or leadership to adopt a new technology or framework.",
    difficulty: "Medium",
    duration: "2-3 min",
    competencies: ["Technical Influence", "ROI Presentation", "Adoption Strategy"]
  },
  {
    id: "ambiguous-requirements",
    category: "Personal",
    title: "Ambiguous Scope",
    question: "Tell me about a time you had to deliver a project with ambiguous or incomplete requirements.",
    difficulty: "Medium",
    duration: "2-3 min",
    competencies: ["Scope Management", "Self-Direction", "Agile Execution"]
  },
  {
    id: "mentoring-peer",
    category: "Leadership",
    title: "Mentoring & Guidance",
    question: "Describe a scenario where you helped mentor a junior developer or peer to overcome a technical hurdle.",
    difficulty: "Easy",
    duration: "1-2 min",
    competencies: ["Mentorship", "Peer Coaching", "Knowledge Sharing"]
  },
  {
    id: "technical-debt",
    category: "Technical",
    title: "Paying Technical Debt",
    question: "How do you handle technical debt? Tell me about a time you convinced stakeholders to prioritize a refactor.",
    difficulty: "Hard",
    duration: "3-4 min",
    competencies: ["Refactoring Strategy", "Debt Negotiation", "Systems Health"]
  },
  {
    id: "innovative-solution",
    category: "Personal",
    title: "Creative Innovation",
    question: "Tell me about a creative or innovative solution you built for a particularly tricky technical problem.",
    difficulty: "Hard",
    duration: "2-3 min",
    competencies: ["Out-of-the-box Logic", "R&D Prototyping", "Problem Solving"]
  }
];

export default function InterviewPrepPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [generalKit, setGeneralKit] = useState<InterviewPrepResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [recording, setRecording] = useState(false);
  const [voiceQuestion, setVoiceQuestion] = useState(
    "Tell me about a time you resolved a major production bottleneck."
  );
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceResult, setVoiceResult] = useState<SpeechAnalysisParsed | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Speech coach state variables
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("production-bottleneck");
  const [customVoiceQuestion, setCustomVoiceQuestion] = useState<string>("");
  const [voiceSearch, setVoiceSearch] = useState("");
  const [voiceCategoryFilter, setVoiceCategoryFilter] = useState("All");
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const [codingImage, setCodingImage] = useState<string | null>(null);
  const [codingLoading, setCodingLoading] = useState(false);
  const [codingResult, setCodingResult] = useState<CodingOcrSolverParsed | null>(null);

  const [qps, setQps] = useState(25000);
  const [nodes, setNodes] = useState<SystemDesignNode[]>([
    { id: "cdn", type: "CDN", name: "Cloudflare Edge", target: "lb" },
    { id: "lb", type: "Load Balancer", name: "Nginx Gateway", target: "web" },
    { id: "web", type: "Web Servers", name: "Node.js API Instances", target: "db" },
    { id: "db", type: "Postgres DB", name: "PostgreSQL Primary", target: "" },
  ]);
  const [sysLoading, setSysLoading] = useState(false);
  const [sysResult, setSysResult] = useState<SystemDesignSimulationParsed | null>(null);

  const [resumes, setResumes] = useState<Pick<Resume, "id" | "created_at" | "file_name">[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeResult, setResumeResult] = useState<CVQuestResumeQuestionsParsed | null>(null);

  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [flashCategory, setFlashCategory] = useState("All");
  const [usage, setUsage] = useState<UsageCheck | null>(null);

  const loadUsage = useCallback(async () => {
    const res = await getToolUsage("interview_prep");
    setUsage(res);
  }, []);

  useEffect(() => {
    async function loadResumes() {
      const data = await getUserResumes();
      setResumes(data);
      if (data.length > 0) setSelectedResumeId(data[0].id);
      loadUsage();
    }
    loadResumes();
  }, [loadUsage]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (recording) {
      setRecordingSeconds(0);
      interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [recording]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const filteredScenarios = useMemo(() => {
    return MOCK_SCENARIOS.filter((s) => {
      const matchesCategory = voiceCategoryFilter === "All" || s.category === voiceCategoryFilter;
      const matchesSearch =
        s.title.toLowerCase().includes(voiceSearch.toLowerCase()) ||
        s.question.toLowerCase().includes(voiceSearch.toLowerCase()) ||
        s.competencies.some((c) => c.toLowerCase().includes(voiceSearch.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [voiceCategoryFilter, voiceSearch]);

  const selectedScenario = useMemo(() => {
    return MOCK_SCENARIOS.find((s) => s.id === selectedScenarioId);
  }, [selectedScenarioId]);

  async function handleGenerateKit() {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setGeneralKit(null);
    const res = await runAnalysis({
      type: "interview_prep",
      jobDescription: jobDescription.trim(),
    });
    setLoading(false);
    if (res.success) {
      setGeneralKit(res.result as InterviewPrepResult);
      await loadUsage();
    } else {
      setError(res.error);
    }
  }

  const startRecording = useCallback(async () => {
    setRecording(true);
    setVoiceTranscript("");
    audioChunksRef.current = [];

    // Start MediaRecorder for backup AI transcription
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let options = {};
      if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm")) {
        options = { mimeType: "audio/webm" };
      }
      const recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
    } catch (mediaErr) {
      console.warn("Failed to initialize background media recorder:", mediaErr);
    }

    const SpeechRecognition =
      (window as WindowWithSpeech).SpeechRecognition ||
      (window as WindowWithSpeech).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";

      let finalTranscript = "";
      rec.onresult = (event: SpeechRecognitionEventInstance) => {
        let interimTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + " ";
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setVoiceTranscript(finalTranscript + interimTranscript);
      };

      rec.onerror = (e: SpeechRecognitionErrorInstance) => {
        if (e.error === "network") {
          console.warn("Speech recognition network error (expected in offline or sandboxed browser environments). Falling back to background audio transcription.");
          toast.info("Speech recognition network error. AI transcription will run when you click stop.");
          recognitionRef.current = null;
        } else {
          console.error("Speech recognition error", e.error, e);
          setRecording(false);
          recognitionRef.current = null;
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
            mediaRecorderRef.current = null;
          }
          switch (e.error) {
            case "not-allowed":
              toast.error("Microphone access denied. Please enable microphone permissions in your browser settings.");
              break;
            case "no-speech":
              toast.warning("No speech was detected. Please try again.");
              break;
            default:
              toast.error(`Speech recognition error: ${e.error || "unknown"}`);
          }
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } else {
      toast.info("Using AI transcription recorder.");
    }
  }, []);

  const stopRecording = useCallback(() => {
    setRecording(false);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    if (mediaRecorderRef.current) {
      const recorder = mediaRecorderRef.current;
      recorder.onstop = async () => {
        recorder.stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
        const mimeType = recorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

        if (!voiceTranscript.trim() && audioBlob.size > 100) {
          setVoiceLoading(true);
          toast.info("Transcribing audio recording using AI...");
          try {
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = async () => {
              const base64data = reader.result as string;
              const res = await transcribeAudioAction(base64data, mimeType);
              setVoiceLoading(false);
              if (res.success) {
                setVoiceTranscript(res.text);
                toast.success("AI audio transcription complete!");
              } else {
                toast.error(res.error || "Failed to transcribe audio. Please type manually.");
              }
            };
          } catch (err) {
            setVoiceLoading(false);
            console.error("Transcription error:", err);
            toast.error("Failed to transcribe audio. Please type manually.");
          }
        } else {
          toast.success("Voice recording captured successfully!");
        }
      };
      recorder.stop();
      mediaRecorderRef.current = null;
    } else {
      toast.success("Voice recording captured successfully!");
    }
  }, [voiceTranscript]);

  async function handleEvaluateSpeech() {
    if (!voiceTranscript.trim()) {
      toast.error("Please record an audio response or type/paste your verbal transcript.");
      return;
    }
    setVoiceLoading(true);
    setVoiceResult(null);
    const res = await evaluateSpeechAction(voiceQuestion, voiceTranscript.trim());
    setVoiceLoading(false);
    if (res.success) {
      setVoiceResult(res.result);
      await loadUsage();
      toast.success("Speech evaluation complete!");
    } else {
      toast.error(res.error);
    }
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setCodingImage(reader.result as string);
      setCodingResult(null);
    };
    reader.readAsDataURL(file);
  }

  async function handleSolveCoding() {
    if (!codingImage) return;
    setCodingLoading(true);
    setCodingResult(null);
    const res = await solveCodingImageAction(codingImage);
    setCodingLoading(false);
    if (res.success) {
      setCodingResult(res.result);
      await loadUsage();
      toast.success("Code solution generated!");
    } else {
      toast.error(res.error);
    }
  }

  function addNode() {
    const id = "node_" + Date.now();
    setNodes([...nodes, { id, type: "Web Servers", name: "New Cluster", target: "" }]);
    setSysResult(null);
  }

  function removeNode(id: string) {
    setNodes(nodes.filter((n) => n.id !== id));
    setSysResult(null);
  }

  function updateNode(id: string, field: string, value: string) {
    setNodes(
      nodes.map((n) => {
        if (n.id === id) {
          return { ...n, [field]: value };
        }
        return n;
      })
    );
    setSysResult(null);
  }

  async function handleSimulateLoad() {
    setSysLoading(true);
    setSysResult(null);
    const res = await simulateSystemDesignAction(JSON.stringify(nodes), qps);
    setSysLoading(false);
    if (res.success) {
      setSysResult(res.result);
      await loadUsage();
      toast.success("Architect load test complete!");
    } else {
      toast.error(res.error);
    }
  }

  async function handleGenerateResumeQuestions() {
    if (!selectedResumeId) {
      toast.error("Please upload a resume PDF first.");
      return;
    }
    setResumeLoading(true);
    setResumeResult(null);
    const res = await generateResumeQuestionsAction(selectedResumeId);
    setResumeLoading(false);
    if (res.success) {
      setResumeResult(res.result);
      await loadUsage();
      toast.success("Diagnostic questions generated!");
    } else {
      toast.error(res.error);
    }
  }

  const filteredFlashcards = FLASHCARDS.filter(
    (c) => flashCategory === "All" || c.category === flashCategory
  );

  const nextFlashcard = () => {
    setCardFlipped(false);
    setFlashcardIndex((flashcardIndex + 1) % filteredFlashcards.length);
  };

  const prevFlashcard = () => {
    setCardFlipped(false);
    setFlashcardIndex(
      (flashcardIndex - 1 + filteredFlashcards.length) % filteredFlashcards.length
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-fade-in text-neutral-200 px-1">
      {/* Title Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
            SIMULATION CONSOLE
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-white font-display mt-2">
            AI Interview Workspace
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Access role simulation decks, voice evaluation modules, architecture tests, and flashcards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-[#5ed29c] animate-pulse" />
          <span className="text-[10px] font-bold text-[#5ed29c] uppercase tracking-wider">
            Elite Simulation Suite
          </span>
        </div>
      </div>

      {usage && <UsageBanner usage={usage} toolLabel="interview prep analyses" />}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        {/* Navigation Tabs List */}
        <TabsList className="flex flex-wrap h-auto gap-1 bg-white/[0.01] border border-white/[0.06] p-1 rounded-xl">
          <TabsTrigger value="general" className="flex items-center gap-2 text-xs font-semibold py-2">
            <GraduationCap className="h-4 w-4" /> Role Prep Kit
          </TabsTrigger>
          <TabsTrigger value="voice" className="flex items-center gap-2 text-xs font-semibold py-2">
            <Mic className="h-4 w-4" /> Speech Coach
          </TabsTrigger>
          <TabsTrigger value="coding" className="flex items-center gap-2 text-xs font-semibold py-2">
            <FileCode className="h-4 w-4" /> Coding OCR
          </TabsTrigger>
          <TabsTrigger value="sysdesign" className="flex items-center gap-2 text-xs font-semibold py-2">
            <Network className="h-4 w-4" /> System Design
          </TabsTrigger>
          <TabsTrigger value="cvquest" className="flex items-center gap-2 text-xs font-semibold py-2">
            <Cpu className="h-4 w-4" /> Resume Qs
          </TabsTrigger>
          <TabsTrigger value="flashcards" className="flex items-center gap-2 text-xs font-semibold py-2">
            <BookOpen className="h-4 w-4" /> Study Cards
          </TabsTrigger>
        </TabsList>

        {usage && !usage.allowed && activeTab !== "flashcards" ? (
          <UpgradePrompt
            variant="card"
            title="Interview Prep Workspace Limit Reached"
            description="You have used both of your free interview prep sessions. Upgrade to Pro monthly or Lifetime access to unlock infinite mock interview kits, speech coach evaluations, coding OCR solvers, and system design simulator runs."
            trigger="limit_reached"
            className="mt-4"
          />
        ) : (
          <>
            {/* Tab 1: Role Prep Kit */}
            <TabsContent value="general" className="space-y-4 outline-none">
          {!generalKit && !loading && (
            <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5">
              <CardHeader className="p-0 pb-4">
                <CardTitle className="text-base font-bold text-white">Generate Study Kit</CardTitle>
                <CardDescription className="text-neutral-400 text-xs mt-1">
                  Submit target requirements to generate technical drills, behavior scenarios, and STAR structured guidelines.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0 pt-2 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="jd" className="text-xs font-bold text-neutral-300">Job Description Specifications</Label>
                  <Textarea
                    id="jd"
                    placeholder="Paste the target job description or specialized role guidelines..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={8}
                    className="bg-black/30 border-white/5 focus:border-[#5ed29c]/40 text-xs rounded-xl"
                  />
                </div>
                <Button
                  onClick={handleGenerateKit}
                  disabled={!jobDescription.trim()}
                  className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs"
                >
                  <Zap className="mr-2 h-4 w-4 fill-current" />
                  Generate Custom Study Kit
                </Button>
              </CardContent>
            </Card>
          )}

          {loading && (
            <Card className="premium-glass luxury-border border-none bg-white/[0.01] py-16 flex flex-col items-center justify-center gap-4 text-center rounded-2xl">
              <Loader2 className="h-10 w-10 animate-spin text-[#5ed29c]" />
              <p className="text-xs font-medium text-neutral-400 animate-pulse">Designing personalized questions and STAR templates...</p>
            </Card>
          )}

          {error && (
            <Card className="border border-rose-500/20 bg-rose-500/5 rounded-2xl p-6 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-rose-400 mx-auto" />
              <div>
                <h3 className="font-bold text-white text-sm">Failed to generate study kit</h3>
                <p className="text-xs text-neutral-400 mt-1">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleGenerateKit} className="border-white/10 hover:bg-white/5">
                Retry
              </Button>
            </Card>
          )}

          {generalKit && (
            <div className="space-y-6">
              <Tabs defaultValue="tech">
                <div className="flex items-center justify-between mb-4">
                  <TabsList className="bg-white/5 border border-white/10 p-0.5 rounded-lg">
                    <TabsTrigger value="tech" className="text-[11px] py-1">Technical Drill ({generalKit.technicalQuestions.length})</TabsTrigger>
                    <TabsTrigger value="behavior" className="text-[11px] py-1">Behavioral Drill ({generalKit.behavioralQuestions.length})</TabsTrigger>
                    <TabsTrigger value="star" className="text-[11px] py-1">STAR Templates ({generalKit.starExamples.length})</TabsTrigger>
                    <TabsTrigger value="tips" className="text-[11px] py-1">Syllabus Tips</TabsTrigger>
                  </TabsList>
                  <Button variant="ghost" size="sm" onClick={() => setGeneralKit(null)} className="text-neutral-400 hover:text-white text-xs">
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Reset
                  </Button>
                </div>

                <TabsContent value="tech" className="space-y-4.5 outline-none">
                  {generalKit.technicalQuestions.map((q, i) => (
                    <AccordionItem key={i} question={q.question} defaultOpen={i === 0}>
                      <div className="space-y-2">
                        <strong className="text-white text-[11px] uppercase tracking-wider block font-bold text-[#5ed29c]">PREPARATION OUTLINE:</strong>
                        <p className="text-[13px] leading-relaxed text-neutral-300 whitespace-pre-wrap">{q.guidance}</p>
                      </div>
                    </AccordionItem>
                  ))}
                </TabsContent>

                <TabsContent value="behavior" className="space-y-4.5 outline-none">
                  {generalKit.behavioralQuestions.map((q, i) => (
                    <AccordionItem key={i} question={q.question} defaultOpen={i === 0}>
                      <div className="space-y-2">
                        <strong className="text-white text-[11px] uppercase tracking-wider block font-bold text-[#5ed29c]">STAR SCENARIO OUTLINE:</strong>
                        <p className="text-[13px] leading-relaxed text-neutral-300 whitespace-pre-wrap">{q.guidance}</p>
                      </div>
                    </AccordionItem>
                  ))}
                </TabsContent>

                <TabsContent value="star" className="space-y-4 outline-none">
                  {generalKit.starExamples.map((s, i) => (
                    <Card key={i} className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
                      <CardHeader className="p-0 pb-3">
                        <CardTitle className="text-xs font-bold text-white">{s.question}</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0 pt-2 text-xs">
                        <div className="grid gap-3 grid-cols-1 md:grid-cols-4">
                          <div className="bg-white/[0.01] p-3.5 rounded-xl border border-white/5">
                            <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest block mb-1">Situation</span>
                            <p className="text-neutral-400 leading-normal">{s.situation}</p>
                          </div>
                          <div className="bg-white/[0.01] p-3.5 rounded-xl border border-white/5">
                            <span className="text-[9px] font-bold text-blue-400 uppercase tracking-widest block mb-1">Task</span>
                            <p className="text-neutral-400 leading-normal">{s.task}</p>
                          </div>
                          <div className="bg-white/[0.01] p-3.5 rounded-xl border border-white/5">
                            <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest block mb-1">Action</span>
                            <p className="text-neutral-400 leading-normal">{s.action}</p>
                          </div>
                          <div className="bg-white/[0.01] p-3.5 rounded-xl border border-white/5">
                            <span className="text-[9px] font-bold text-[#5ed29c] uppercase tracking-widest block mb-1">Result</span>
                            <p className="text-neutral-400 leading-normal">{s.result}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="tips" className="outline-none">
                  <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
                    <CardHeader className="p-0 pb-3">
                      <CardTitle className="text-sm font-bold text-white">Recommended Strategy Outline</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 pt-2">
                      <ul className="space-y-4">
                        {generalKit.preparationTips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-3.5 text-xs">
                            <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-[#5ed29c]/10 border border-[#5ed29c]/20 text-[10px] font-bold text-[#5ed29c]">
                              {i + 1}
                            </span>
                            <span className="text-neutral-300 leading-relaxed pt-0.5">{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Speech Coach */}
        <TabsContent value="voice" className="space-y-4 outline-none">
          <style>{`
            @keyframes voice-wave-bar {
              0%, 100% { height: 6px; }
              50% { height: 26px; }
            }
            .wave-bar-1 { animation: voice-wave-bar 1.2s ease-in-out infinite; }
            .wave-bar-2 { animation: voice-wave-bar 0.9s ease-in-out infinite 0.2s; }
            .wave-bar-3 { animation: voice-wave-bar 1.4s ease-in-out infinite 0.4s; }
            .wave-bar-4 { animation: voice-wave-bar 0.8s ease-in-out infinite 0.1s; }
            .wave-bar-5 { animation: voice-wave-bar 1.1s ease-in-out infinite 0.3s; }
            .wave-bar-6 { animation: voice-wave-bar 1.3s ease-in-out infinite 0.5s; }
            .wave-bar-7 { animation: voice-wave-bar 0.7s ease-in-out infinite 0.2s; }
            .wave-bar-8 { animation: voice-wave-bar 1.0s ease-in-out infinite 0.4s; }
          `}</style>

          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4 border-b border-white/5">
              <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                <Mic className="h-5 w-5 text-[#5ed29c]" /> Behavioral Speech Diagnostics
              </CardTitle>
              <CardDescription className="text-neutral-400 text-xs mt-1">
                Select an engineering scenario from the deck or create a custom prompt, capture your response, and get structured STAR grading.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-4">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Left Panel: Scenarios Catalog Selector */}
                <div className="lg:col-span-2 space-y-3.5 border-r border-white/5 pr-0 lg:pr-6">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-neutral-300">Choose Scenario Prompt</Label>
                    
                    {/* Search bar */}
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-neutral-500" />
                      <Input
                        placeholder="Search scenarios or skills..."
                        value={voiceSearch}
                        onChange={(e) => setVoiceSearch(e.target.value)}
                        className="pl-9 text-xs bg-black/40 border-white/5 focus:border-[#5ed29c]/40 rounded-xl h-9"
                      />
                    </div>

                    {/* Category pills */}
                    <div className="flex flex-wrap items-center gap-1 pb-1">
                      {["All", "Technical", "Behavioral", "Conflict", "Leadership", "Personal"].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setVoiceCategoryFilter(cat)}
                          className={cn(
                            "px-2.5 py-1 text-[9px] font-bold rounded-lg uppercase tracking-wider border transition-all duration-200",
                            voiceCategoryFilter === cat
                              ? "bg-[#5ed29c]/10 border-[#5ed29c]/40 text-[#5ed29c]"
                              : "bg-white/[0.005] border-white/5 text-neutral-400 hover:text-white hover:bg-white/[0.015]"
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Scenarios List */}
                  <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {/* Custom Prompt Trigger */}
                    <div
                      onClick={() => {
                        setSelectedScenarioId("custom");
                        setVoiceQuestion(customVoiceQuestion || "Describe a recent technical project you drove to completion.");
                        setVoiceTranscript("");
                        setVoiceResult(null);
                      }}
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all duration-300 cursor-pointer flex items-center justify-between",
                        selectedScenarioId === "custom"
                          ? "border-[#5ed29c]/40 bg-white/[0.03] shadow-md shadow-[#5ed29c]/5"
                          : "border-dashed border-white/10 bg-white/[0.005] hover:bg-white/[0.015] hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "h-8 w-8 rounded-lg flex items-center justify-center border",
                          selectedScenarioId === "custom" ? "bg-[#5ed29c]/10 border-[#5ed29c]/20 text-[#5ed29c]" : "bg-white/5 border-white/10 text-neutral-400"
                        )}>
                          <Plus className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white">Custom Scenario Prompt</h4>
                          <p className="text-[9px] text-neutral-400">Design your own target prompt</p>
                        </div>
                      </div>
                      {selectedScenarioId === "custom" && <Check className="h-3.5 w-3.5 text-[#5ed29c]" />}
                    </div>

                    {filteredScenarios.map((scenario) => (
                      <div
                        key={scenario.id}
                        onClick={() => {
                          setSelectedScenarioId(scenario.id);
                          setVoiceQuestion(scenario.question);
                          setVoiceTranscript("");
                          setVoiceResult(null);
                        }}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-all duration-300 cursor-pointer flex flex-col gap-1.5",
                          selectedScenarioId === scenario.id
                            ? "border-[#5ed29c]/40 bg-white/[0.03] shadow-md shadow-[#5ed29c]/5"
                            : "border-white/5 bg-white/[0.005] hover:bg-white/[0.015] hover:border-white/10"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-bold uppercase tracking-wider text-neutral-500">
                            {scenario.category}
                          </span>
                          <div className="flex items-center gap-1.5 text-[8px] text-neutral-500 font-mono">
                            <span className={cn(
                              "font-bold uppercase px-1 rounded",
                              scenario.difficulty === "Easy" && "bg-emerald-500/5 text-emerald-400/80",
                              scenario.difficulty === "Medium" && "bg-amber-500/5 text-amber-400/80",
                              scenario.difficulty === "Hard" && "bg-rose-500/5 text-rose-400/80",
                            )}>
                              {scenario.difficulty}
                            </span>
                            <span>·</span>
                            <span className="flex items-center gap-0.5">
                              <Clock className="h-2 w-2" /> {scenario.duration}
                            </span>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-white leading-tight">{scenario.title}</h4>
                          <p className="text-[10px] text-neutral-400 line-clamp-1 mt-0.5">{scenario.question}</p>
                        </div>
                      </div>
                    ))}

                    {filteredScenarios.length === 0 && (
                      <div className="text-center py-10 text-neutral-500 text-xs">
                        No scenarios match your search query.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Panel: Workspace Console */}
                <div className="lg:col-span-3 space-y-4">
                  {/* Scenario Description Display */}
                  <div className="bg-black/30 border border-white/5 p-4 rounded-2xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                      <span className="text-[9px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2 py-0.5 rounded">
                        {selectedScenarioId === "custom" ? "Custom Scenario" : `${selectedScenario?.category} Drill`}
                      </span>
                      {selectedScenario && (
                        <div className="flex items-center gap-2 text-[9px] text-neutral-400 font-mono">
                          <span className={cn(
                            "px-1.5 py-0.5 rounded font-bold uppercase",
                            selectedScenario.difficulty === "Easy" && "bg-emerald-500/10 text-emerald-400",
                            selectedScenario.difficulty === "Medium" && "bg-amber-500/10 text-amber-400",
                            selectedScenario.difficulty === "Hard" && "bg-rose-500/10 text-rose-400",
                          )}>
                            {selectedScenario.difficulty}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-0.5">
                            <Clock className="h-3 w-3" /> {selectedScenario.duration}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="voice-prompt-val" className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Target Question Prompt</Label>
                      {selectedScenarioId === "custom" ? (
                        <Textarea
                          id="voice-prompt-val"
                          placeholder="Type your custom interview question or prompt here..."
                          value={customVoiceQuestion}
                          onChange={(e) => {
                            setCustomVoiceQuestion(e.target.value);
                            setVoiceQuestion(e.target.value);
                          }}
                          rows={2}
                          className="text-xs bg-black/40 border-white/5 focus:border-[#5ed29c]/40 rounded-xl leading-relaxed resize-none"
                        />
                      ) : (
                        <p className="text-sm font-semibold text-white leading-relaxed">
                          &ldquo;{voiceQuestion}&rdquo;
                        </p>
                      )}
                    </div>

                    {selectedScenario && (
                      <div className="space-y-1 pt-1.5 border-t border-white/5">
                        <span className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest block">Evaluates Competencies:</span>
                        <div className="flex flex-wrap gap-1">
                          {selectedScenario.competencies.map((comp, idx) => (
                            <Badge key={idx} variant="outline" className="text-[8px] border-white/5 bg-white/[0.005] text-neutral-400 font-medium px-2 py-0.5">
                              {comp}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Audio Recording console */}
                  <div className="bg-black/30 border border-white/5 rounded-2xl p-5 flex flex-col items-center justify-center gap-4 text-center">
                    {/* Bouncing audio wave */}
                    <div className="flex items-end gap-1 h-8">
                      {recording ? (
                        <>
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-1" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-2" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-3" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-4" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-5" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-6" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-7" />
                          <div className="w-1 bg-[#5ed29c] rounded-full wave-bar-8" />
                        </>
                      ) : (
                        <>
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                          <div className="w-1 h-1.5 bg-neutral-700 rounded-full" />
                        </>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-1.5">
                      {!recording ? (
                        <Button
                          onClick={startRecording}
                          className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-full h-12 w-12 flex items-center justify-center transition shadow-[0_0_15px_rgba(239,68,68,0.1)] group"
                        >
                          <Mic className="h-5 w-5 transition-transform group-hover:scale-110" />
                        </Button>
                      ) : (
                        <Button
                          onClick={stopRecording}
                          className="bg-red-500 hover:bg-red-600 text-white rounded-full h-12 w-12 flex items-center justify-center animate-pulse relative shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                        >
                          <MicOff className="h-5 w-5" />
                          <span className="absolute -inset-1 rounded-full bg-red-500/15 animate-ping" />
                        </Button>
                      )}

                      <div className="text-[11px] font-mono font-bold tracking-wider text-neutral-300">
                        {recording ? formatTimer(recordingSeconds) : "00:00"}
                      </div>
                    </div>

                    <p className="text-[9px] text-neutral-400 leading-normal max-w-[280px]">
                      {recording ? "Recording active. Speak clearly..." : "Click the microphone button to capture speech audio response."}
                    </p>

                    <div className="w-full space-y-2 text-left mt-1.5 border-t border-white/5 pt-3">
                      <Label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wide">Real-time Transcript</Label>
                      <Textarea
                        placeholder="Transcription captures verbally. You can also write or edit text manually here..."
                        value={voiceTranscript}
                        onChange={(e) => setVoiceTranscript(e.target.value)}
                        rows={4}
                        className="text-xs bg-black/40 border-white/5 focus:border-[#5ed29c]/40 rounded-xl leading-relaxed resize-y"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleEvaluateSpeech}
                      disabled={voiceLoading || !voiceTranscript.trim()}
                      className="flex-1 bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs"
                    >
                      {voiceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Sparkles className="h-3.5 w-3.5 text-[#070b0a] mr-1.5" />}
                      Evaluate Verbal Response
                    </Button>
                    {(voiceTranscript.trim() || voiceResult) && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setVoiceTranscript("");
                          setVoiceResult(null);
                        }}
                        className="border-white/10 hover:bg-white/5 text-xs text-neutral-400 hover:text-white"
                      >
                        Reset Workspace
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {voiceLoading && (
            <Card className="premium-glass py-12 flex flex-col items-center justify-center gap-4 text-center rounded-2xl border-none">
              <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
              <p className="text-xs text-neutral-400 animate-pulse">Running STAR structural logic scoring and phrasing metrics...</p>
            </Card>
          )}

          {voiceResult && (
            <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5">
              <CardHeader className="p-0 pb-4 border-b border-white/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-white">Grading Analytics</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-400 font-semibold">Mock Score:</span>
                  <span className={cn(
                    "text-sm font-bold font-mono",
                    voiceResult.score >= 80 ? "text-[#5ed29c]" : voiceResult.score >= 60 ? "text-amber-400" : "text-rose-400"
                  )}>{voiceResult.score} / 100</span>
                </div>
              </CardHeader>
              <CardContent className="p-0 pt-4 space-y-4 text-xs">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Synthesis Feedback:</h4>
                  <p className="text-neutral-300 leading-relaxed mt-1">{voiceResult.feedback}</p>
                </div>

                <div className="grid gap-3 grid-cols-1 md:grid-cols-2">
                  <div className="bg-white/[0.01] p-3 rounded-xl border border-white/5 space-y-1">
                    <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest">SITUATION & TASK COMPLIANCE</span>
                    <p className="text-neutral-400 leading-relaxed mt-1">
                      <strong>Situation:</strong> {voiceResult.starAnalysis.situation || "Not identified"} <br />
                      <strong>Task:</strong> {voiceResult.starAnalysis.task || "Not identified"}
                    </p>
                  </div>
                  <div className="bg-white/[0.01] p-3 rounded-xl border border-white/5 space-y-1">
                    <span className="text-[9px] font-bold text-[#5ed29c] uppercase tracking-widest">ACTION & RESULT METRICS</span>
                    <p className="text-neutral-400 leading-relaxed mt-1">
                      <strong>Action:</strong> {voiceResult.starAnalysis.action || "Not identified"} <br />
                      <strong>Result:</strong> {voiceResult.starAnalysis.result || "Not identified"}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Improvement Coaching Plan:</h4>
                  <ul className="space-y-2 mt-2">
                    {voiceResult.improvementTips.map((tip: string, i: number) => (
                      <li key={i} className="text-neutral-300 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#5ed29c]/80 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 3: Coding OCR */}
        <TabsContent value="coding" className="space-y-4 outline-none">
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base font-bold text-white">Coding OCR Assistant</CardTitle>
              <CardDescription className="text-neutral-400 text-xs mt-1">
                Upload images/screenshots of whiteboard problems to generate complexity breakdowns.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2 space-y-4">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-neutral-300">Target Screenshot</Label>
                  <label
                    htmlFor="coding-upload"
                    className="flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl h-48 bg-black/20 hover:bg-white/[0.02] hover:border-[#5ed29c]/40 transition duration-300 cursor-pointer text-center px-4"
                  >
                    {codingImage ? (
                      <img src={codingImage} alt="Uploaded challenge" className="max-h-40 max-w-full rounded border border-white/10 object-contain shadow" />
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-neutral-500 mb-2" />
                        <span className="text-xs font-bold text-neutral-300">Click to import image</span>
                        <span className="text-[10px] text-neutral-500 mt-1">PNG, JPG, or WEBP formats</span>
                      </>
                    )}
                    <input
                      id="coding-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex flex-col justify-between">
                  <div className="space-y-3.5 text-xs text-neutral-400 leading-relaxed">
                    <h3 className="font-bold text-white">Console Instructions:</h3>
                    <ul className="space-y-1.5 list-disc list-inside">
                      <li>Capture whiteboard tasks or LeetCode questions.</li>
                      <li>Upload the raw screenshot or picture.</li>
                      <li>The engine will extract logic scripts and build optimal python code blocks.</li>
                    </ul>
                  </div>

                  {codingImage && (
                    <div className="flex gap-3 mt-4">
                      <Button
                        onClick={handleSolveCoding}
                        disabled={codingLoading}
                        className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs"
                      >
                        {codingLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Sparkles className="h-3.5 w-3.5 text-[#070b0a] mr-1.5" />}
                        Generate Solution
                      </Button>
                      <Button variant="outline" className="border-white/10 hover:bg-white/5 text-xs" onClick={() => { setCodingImage(null); setCodingResult(null); }}>
                        Clear
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {codingLoading && (
            <Card className="premium-glass py-12 flex flex-col items-center justify-center gap-4 text-center border-none">
              <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
              <p className="text-xs text-neutral-400 animate-pulse">Decrypting whiteboard structures and drafting optimal solution loops...</p>
            </Card>
          )}

          {codingResult && (
            <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5">
              <CardHeader className="p-0 pb-4 border-b border-white/5">
                <div className="flex flex-col gap-1">
                  <CardTitle className="text-sm font-bold text-[#5ed29c] font-display">{codingResult.title}</CardTitle>
                  <div className="flex items-center gap-4 text-[10px] text-neutral-400 font-mono mt-1">
                    <span>TIME BOUNDS: {codingResult.complexity.time}</span>
                    <span>·</span>
                    <span>SPACE BOUNDS: {codingResult.complexity.space}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 pt-4 space-y-4 text-xs">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Problem Transcript:</h4>
                  <p className="text-neutral-300 whitespace-pre-line leading-relaxed mt-1">{codingResult.description}</p>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Algorithmic Strategy:</h4>
                  <p className="text-neutral-300 leading-relaxed mt-1">{codingResult.approach}</p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Optimized Script Implementation:</h4>
                  <Tabs defaultValue="python">
                    <TabsList className="bg-white/5 border border-white/10 p-0.5 rounded-lg">
                      {codingResult.codeSolutions.map((sol, idx) => (
                        <TabsTrigger key={idx} value={sol.language} className="text-[10px] uppercase py-1">
                          {sol.language}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {codingResult.codeSolutions.map((sol, idx) => (
                      <TabsContent key={idx} value={sol.language} className="outline-none pt-2">
                        <pre className="bg-black/40 border border-white/5 p-4 rounded-xl overflow-x-auto text-[11px] font-mono text-[#5ed29c] select-all leading-normal max-h-80">
                          <code>{sol.code}</code>
                        </pre>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 4: System Design */}
        <TabsContent value="sysdesign" className="space-y-4 outline-none">
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base font-bold text-white">System Architecture Simulator</CardTitle>
              <CardDescription className="text-neutral-400 text-xs mt-1">
                Configure connection topologies and run stresses to analyze limits and failure scopes.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2 space-y-4">
              <div className="space-y-4 border-b border-white/5 pb-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="qps-slider" className="text-xs font-bold text-neutral-300">Query Volume (QPS)</Label>
                    <p className="text-[10px] text-neutral-400">Drag to control stressors volume.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={qps}
                      onChange={(e) => setQps(parseInt(e.target.value) || 1000)}
                      className="w-28 text-xs font-bold text-[#5ed29c] bg-black/40 border-white/5 rounded-lg h-8"
                    />
                    <span className="text-[10px] text-neutral-400 uppercase font-bold">Qps</span>
                  </div>
                </div>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-4 items-center">
                  <input
                    id="qps-slider"
                    type="range"
                    min="1000"
                    max="500000"
                    step="5000"
                    value={qps}
                    onChange={(e) => setQps(parseInt(e.target.value))}
                    className="col-span-3 accent-[#5ed29c]"
                  />
                  <div className="text-right sm:text-left text-xs font-bold text-neutral-400">
                    {qps >= 100000 ? (qps / 1000).toFixed(0) + "k QPS (High Load)" : qps + " QPS"}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-neutral-400 uppercase">CLUSTER TOPOLOGY ({nodes.length} COMPONENTS)</h3>
                  <Button size="sm" onClick={addNode} className="text-xs bg-white/5 border border-white/10 hover:bg-white/10 text-white">
                    Add Component
                  </Button>
                </div>

                <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                  {nodes.map((n) => (
                    <Card key={n.id} className="bg-white/[0.005] border border-white/5 rounded-xl">
                      <CardContent className="p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge className="bg-white/5 border border-white/10 text-neutral-300 text-[9px] font-bold tracking-widest">{n.type}</Badge>
                          <button onClick={() => removeNode(n.id)} className="text-neutral-500 hover:text-red-400 text-xs font-bold transition">
                            Delete
                          </button>
                        </div>

                        <div className="grid gap-2 grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-neutral-500 uppercase block">Label Name</label>
                            <Input
                              type="text"
                              value={n.name}
                              onChange={(e) => updateNode(n.id, "name", e.target.value)}
                              className="h-8 text-xs bg-black/40 border-white/5 rounded-lg text-white"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[9px] font-bold text-neutral-500 uppercase block">Traces To Connection</label>
                            <select
                              value={n.target}
                              onChange={(e) => updateNode(n.id, "target", e.target.value)}
                              className="w-full bg-black border border-white/5 h-8 px-2 rounded-lg text-xs text-white outline-none"
                            >
                              <option value="">(Terminal Target)</option>
                              {nodes.filter((item) => item.id !== n.id).map((item) => (
                                <option key={item.id} value={item.id}>{item.name} ({item.type})</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleSimulateLoad} disabled={sysLoading || nodes.length === 0} className="w-full sm:w-auto bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.2)]">
                  {sysLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
                  Simulate Stress Test
                </Button>
              </div>
            </CardContent>
          </Card>

          {sysLoading && (
            <Card className="premium-glass py-12 flex flex-col items-center justify-center gap-4 text-center border-none">
              <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
              <p className="text-xs text-neutral-400 animate-pulse">Executing simulation workloads across cluster paths...</p>
            </Card>
          )}

          {sysResult && (
            <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5">
              <CardHeader className="p-0 pb-4 border-b border-white/5 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold text-white">Stress Test Metrics</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-400 font-semibold">Resilience Index:</span>
                  <span className={cn(
                    "text-sm font-bold font-mono",
                    sysResult.score >= 80 ? "text-[#5ed29c]" : sysResult.score >= 60 ? "text-amber-400" : "text-rose-400"
                  )}>{sysResult.score} / 100</span>
                </div>
              </CardHeader>
              <CardContent className="p-0 pt-4 space-y-4 text-xs">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Simulation Summary:</h4>
                  <p className="text-neutral-300 leading-relaxed mt-1">{sysResult.summary}</p>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Component Metrics:</h4>
                  <div className="grid gap-3 grid-cols-2 md:grid-cols-4 mt-2">
                    {sysResult.nodeMetrics.map((m, idx) => {
                      const matchedNode = nodes.find((item) => item.id === m.id);
                      return (
                        <div key={idx} className="bg-white/[0.01] p-3 rounded-xl border border-white/5 space-y-1">
                          <span className="text-[10px] font-bold text-white block truncate">{matchedNode?.name || m.id}</span>
                          <div className="flex items-center justify-between text-[10px] mt-1">
                            <span className="text-neutral-400">{m.qps} QPS</span>
                            <span className={cn(
                              "font-bold uppercase text-[9px] px-1 py-0.5 rounded",
                              m.status === "healthy" ? "bg-emerald-500/10 text-emerald-400" : m.status === "warning" ? "bg-amber-500/10 text-amber-400" : "bg-rose-500/10 text-rose-400"
                            )}>{m.status}</span>
                          </div>
                          <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden mt-1.5">
                            <div
                              style={{ width: `${m.utilization}%` }}
                              className={cn(
                                "h-full rounded-full",
                                m.utilization >= 80 ? "bg-rose-500" : m.utilization >= 50 ? "bg-amber-500" : "bg-[#5ed29c]"
                              )}
                            />
                          </div>
                          <span className="text-[9px] text-neutral-500 block text-right mt-0.5">{m.utilization}% Utilization</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
                  <div className="bg-rose-500/5 p-3.5 rounded-xl border border-rose-500/10 space-y-1">
                    <span className="text-[9px] font-bold text-rose-400 uppercase tracking-widest flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Bottlenecks Isolated
                    </span>
                    <ul className="text-neutral-400 list-disc list-inside space-y-0.5 mt-1">
                      {sysResult.bottlenecks.map((b: string, i: number) => (
                        <li key={i}>{b}</li>
                      ))}
                      {sysResult.bottlenecks.length === 0 && <li>None isolated.</li>}
                    </ul>
                  </div>
                  <div className="bg-amber-500/5 p-3.5 rounded-xl border border-amber-500/10 space-y-1">
                    <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Cascading Paths
                    </span>
                    <ul className="text-neutral-400 list-disc list-inside space-y-0.5 mt-1">
                      {sysResult.cascadingFailures.map((cf: string, i: number) => (
                        <li key={i}>{cf}</li>
                      ))}
                      {sysResult.cascadingFailures.length === 0 && <li>No cascading paths identified.</li>}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Architect Tuning Plan:</h4>
                  <ul className="space-y-2 mt-2">
                    {sysResult.recommendations.map((rec: string, i: number) => (
                      <li key={i} className="text-neutral-300 flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#5ed29c]/80 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 5: Resume targeted Qs */}
        <TabsContent value="cvquest" className="space-y-4 outline-none">
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base font-bold text-white">CV Diagnostics generator (CVQuest)</CardTitle>
              <CardDescription className="text-neutral-400 text-xs mt-1">
                Pinpoint targeted projects in your resume PDF to produce specific logic check questions.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 pt-2 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="resume-select" className="text-xs font-bold text-neutral-300">Select Indexed Resume</Label>
                  <select
                    id="resume-select"
                    value={selectedResumeId}
                    onChange={(e) => {
                      setSelectedResumeId(e.target.value);
                      setResumeResult(null);
                    }}
                    className="w-full bg-black/40 border border-white/5 p-2 rounded-xl text-xs text-white outline-none"
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.file_name} ({formatDate(r.created_at)})
                      </option>
                    ))}
                    {resumes.length === 0 && (
                      <option value="">No resumes found. Please upload one in Resumes page.</option>
                    )}
                  </select>
                </div>

                <Button
                  onClick={handleGenerateResumeQuestions}
                  disabled={resumeLoading || resumes.length === 0}
                  className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs"
                >
                  <Cpu className="h-4 w-4 mr-1.5" />
                  Generate Targeted Questions
                </Button>
              </div>
            </CardContent>
          </Card>

          {resumeLoading && (
            <Card className="premium-glass py-12 flex flex-col items-center justify-center gap-4 text-center border-none">
              <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
              <p className="text-xs text-neutral-400 animate-pulse">Structuring project timelines and drafting logic deep-dives...</p>
            </Card>
          )}

          {resumeResult && (
            <div className="space-y-3.5">
              <h3 className="text-xs font-bold tracking-wider text-neutral-400 uppercase">PROJECT PROMPTS ({resumeResult.questions.length})</h3>
              {resumeResult.questions.map((item, idx) => (
                <Card key={idx} className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5">
                  <CardHeader className="p-0 pb-3 flex flex-row items-center justify-between border-b border-white/5">
                    <span className="text-[10px] font-bold text-[#5ed29c] uppercase tracking-widest">Project Scope: {item.project}</span>
                    <Badge className="bg-white/5 border border-white/10 text-neutral-400 text-[8px] uppercase font-semibold">Direct Audit</Badge>
                  </CardHeader>
                  <CardContent className="p-0 pt-3 space-y-3 text-xs">
                    <h4 className="font-bold text-white leading-snug">{item.question}</h4>
                    <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 space-y-1.5">
                      <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest block">Expected keyword indicators:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.expectedKeywords.map((kw: string, i: number) => (
                          <Badge key={i} className="bg-white/5 border border-white/10 hover:bg-white/10 text-neutral-300 text-[10px] font-mono px-2 py-0.5 rounded">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
          </>
        )}

        {/* Tab 6: DevOps Flashcards */}
        <TabsContent value="flashcards" className="space-y-4 outline-none">
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4 border-b border-white/5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-bold text-white">DevOps & System Drills</CardTitle>
                <CardDescription className="text-neutral-400 text-xs mt-1">Foundational drills for scale metrics.</CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Category:</span>
                <select
                  value={flashCategory}
                  onChange={(e) => {
                    setFlashCategory(e.target.value);
                    setFlashcardIndex(0);
                    setCardFlipped(false);
                  }}
                  className="bg-black border border-white/5 px-2 py-1 rounded-lg text-xs text-white outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="DevOps">DevOps</option>
                  <option value="Algorithms">Algorithms</option>
                  <option value="System Design">System Design</option>
                </select>
              </div>
            </CardHeader>

            <CardContent className="p-0 pt-8 flex flex-col items-center justify-center gap-6">
              {filteredFlashcards.length > 0 ? (
                <>
                  <div
                    onClick={() => setCardFlipped(!cardFlipped)}
                    className={cn(
                      "w-full max-w-lg h-56 rounded-2xl border p-6 flex flex-col items-center justify-center text-center cursor-pointer shadow-xl select-none transition-all duration-300 relative overflow-hidden",
                      cardFlipped
                        ? "bg-[#5ed29c]/5 border-[#5ed29c]/30 text-white"
                        : "bg-white/[0.005] border-white/10 hover:border-white/20 text-white"
                    )}
                  >
                    <div className="absolute top-3 left-3">
                      <Badge className="bg-white/5 border border-white/10 text-neutral-300 text-[8px] uppercase tracking-widest font-bold">
                        {filteredFlashcards[flashcardIndex].category}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3 text-[8px] text-neutral-500 uppercase font-bold tracking-wider">
                      {cardFlipped ? "Answer Panel" : "Question Panel"}
                    </div>

                    <div className="px-4">
                      {cardFlipped ? (
                        <p className="text-xs leading-relaxed text-neutral-400 whitespace-pre-line">
                          {filteredFlashcards[flashcardIndex].answer}
                        </p>
                      ) : (
                        <h3 className="text-sm font-bold text-white leading-snug font-display">
                          {filteredFlashcards[flashcardIndex].question}
                        </h3>
                      )}
                    </div>

                    <div className="absolute bottom-3 text-[8px] text-neutral-500 uppercase tracking-widest">
                      Click Card to Flip
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <Button variant="outline" className="border-white/10 hover:bg-white/5 text-xs h-8" onClick={prevFlashcard}>
                      Previous
                    </Button>
                    <span className="text-xs text-neutral-400 font-mono">
                      {flashcardIndex + 1} of {filteredFlashcards.length}
                    </span>
                    <Button variant="outline" className="border-white/10 hover:bg-white/5 text-xs h-8" onClick={nextFlashcard}>
                      Next Card
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-neutral-400">No cards in selected query bounds.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
