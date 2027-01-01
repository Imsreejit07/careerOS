"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { parseResumeProfile } from "@/lib/matcher";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

interface SkillNode {
  id: string;
  name: string;
  desc: string;
  status: "completed" | "current" | "locked";
  resources: string[];
  hours: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
}

interface Milestone {
  title: string;
  desc: string;
  skills: string[];
  progress: number;
  targetDate: string;
  status: "completed" | "active" | "locked";
}

interface RoadmapData {
  roleName: string;
  description: string;
  progress: number;
  skills: SkillNode[];
  milestones: Milestone[];
  learningRecommendations: { title: string; provider: string; duration: string; type: string; link: string }[];
}

export interface RoadmapResponse {
  hasResume: boolean;
  matchedTrack: "frontend" | "backend";
  matchedRoleName: string;
  frontend: RoadmapData;
  backend: RoadmapData;
}

export async function getRoadmapData(): Promise<RoadmapResponse> {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Not authenticated");
  }

  const derivedUuid = getUuidFromClerkId(userId);
  const supabase = createSupabaseAdminClient();

  // Fetch only the latest resume text (avoid pulling all historical resumes)
  const { data: latestResume } = await supabase
    .from("resumes")
    .select("raw_text")
    .eq("user_id", derivedUuid)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const hasResume = !!latestResume;

  let userSkills: string[] = [];
  let matchedRoleName = "Software Engineer";
  let matchedTrack: "frontend" | "backend" = "frontend";

  if (latestResume?.raw_text) {
    try {
      const parsedProfile = parseResumeProfile(latestResume.raw_text);
      userSkills = (parsedProfile.skills || []).map((s) => s.toLowerCase());
      matchedRoleName = parsedProfile.title || "Software Engineer";
      
      const isFrontend = /frontend|react|ui|ux|web/i.test(matchedRoleName);
      matchedTrack = isFrontend ? "frontend" : "backend";
    } catch (e) {
      console.warn("Failed to parse resume profile in roadmap action:", e);
    }
  }

  // Define Skill Node Mappings for matching logic
  const frontendSkillDefinitions = [
    {
      id: "fe-1",
      name: "Core Web Foundations",
      desc: "Semantic HTML5, CSS Grid/Flexbox, and Modern ES6+ JavaScript execution scopes.",
      keywords: ["html", "css", "javascript", "js", "es6", "flexbox", "grid", "dom"],
      resources: ["MDN Web Docs — HTML & CSS", "JavaScript Info — Core Language"],
      hours: 45,
      difficulty: "Beginner" as const,
    },
    {
      id: "fe-2",
      name: "React Design Patterns",
      desc: "Hooks lifecycle, context state pipelines, compound components, and rendering optimizations.",
      keywords: ["react", "hooks", "redux", "context", "state management", "props"],
      resources: ["React Official Documentation", "Kent C. Dodds — Epic React"],
      hours: 60,
      difficulty: "Intermediate" as const,
    },
    {
      id: "fe-3",
      name: "Tailwind CSS & Aesthetics",
      desc: "Utility first variables, layouts, micro-animations with Framer Motion, and design tokens.",
      keywords: ["tailwind", "css", "styling", "framer motion", "animations", "sass", "less"],
      resources: ["Tailwind Official Documentation", "Framer Motion Guides"],
      hours: 30,
      difficulty: "Intermediate" as const,
    },
    {
      id: "fe-4",
      name: "TypeScript Integration",
      desc: "Strict type safety, generic interfaces, union mapping, and React TS compilers.",
      keywords: ["typescript", "ts", "type safety", "generics", "interfaces"],
      resources: ["TypeScript Deep Dive", "Total TypeScript by Matt Pocock"],
      hours: 40,
      difficulty: "Intermediate" as const,
    },
    {
      id: "fe-5",
      name: "Next.js Framework Scale",
      desc: "Server components vs Client components, App Router, SSR hydration, and layout cache keys.",
      keywords: ["next.js", "nextjs", "app router", "ssr", "server components", "server actions"],
      resources: ["Next.js Learn Course", "Lee Robinson — Next.js Mastery"],
      hours: 50,
      difficulty: "Advanced" as const,
    },
    {
      id: "fe-6",
      name: "Frontend Testing & CI/CD",
      desc: "Component testing with Vitest, E2E checks with Playwright, and deployment actions.",
      keywords: ["testing", "vitest", "jest", "playwright", "cypress", "ci/cd", "github actions", "gitlab"],
      resources: ["Testing JavaScript", "Playwright official tutorial"],
      hours: 35,
      difficulty: "Advanced" as const,
    },
  ];

  const backendSkillDefinitions = [
    {
      id: "be-1",
      name: "Backend Runtimes (Node/Go)",
      desc: "Concurrent loop execution models, server routers, and middleware integrations.",
      keywords: ["node", "nodejs", "go", "golang", "runtime", "express", "backend"],
      resources: ["Node.js Best Practices", "A Tour of Go"],
      hours: 50,
      difficulty: "Beginner" as const,
    },
    {
      id: "be-2",
      name: "Relational DBs & SQL Ops",
      desc: "Database schemas, query optimizations, indexes, transactional isolation levels, and pool scaling.",
      keywords: ["sql", "postgres", "postgresql", "mysql", "database", "databases", "query", "queries", "transactions"],
      resources: ["SQL Bolt", "Designing Data Intensive Applications"],
      hours: 65,
      difficulty: "Intermediate" as const,
    },
    {
      id: "be-3",
      name: "REST & gRPC API Protocols",
      desc: "Payload serialization, status codes, protocol buffers, and microservices connectivity.",
      keywords: ["rest", "grpc", "api", "apis", "protocols", "protocol buffers", "http"],
      resources: ["gRPC documentation", "RESTful API guidelines"],
      hours: 35,
      difficulty: "Intermediate" as const,
    },
    {
      id: "be-4",
      name: "Distributed Caching (Redis)",
      desc: "In-memory caching keys, serialization patterns, eviction policies, and pub/sub messaging.",
      keywords: ["redis", "caching", "cache", "memcached"],
      resources: ["Redis University", "Distributed cache architectures"],
      hours: 30,
      difficulty: "Intermediate" as const,
    },
    {
      id: "be-5",
      name: "Docker & Container Topology",
      desc: "Multi stage Dockerfiles, layer caching, volume mounts, and network links configuration.",
      keywords: ["docker", "container", "containers", "kubernetes", "k8s"],
      resources: ["Docker Mastery by Bret Fisher", "Container guidelines"],
      hours: 45,
      difficulty: "Intermediate" as const,
    },
    {
      id: "be-6",
      name: "System Scale & CDNs",
      desc: "Load balancers, consistent hashing rings, rate limiting, and geo routing.",
      keywords: ["scale", "scaling", "cdn", "load balancing", "consistent hashing", "system design", "microservices"],
      resources: ["Alex Xu — System Design Interview", "System design roadmap"],
      hours: 70,
      difficulty: "Advanced" as const,
    },
  ];

  // Helper to compile skill node statuses dynamically
  function computeSkills(
    defs: typeof frontendSkillDefinitions
  ): SkillNode[] {
    let firstUncompletedFound = false;

    return defs.map((def) => {
      // Check if any keyword matches userSkills
      const isCompleted = hasResume && def.keywords.some((kw) =>
        userSkills.some((us) => us.includes(kw) || kw.includes(us))
      );

      let status: "completed" | "current" | "locked" = "locked";
      if (isCompleted) {
        status = "completed";
      } else if (!firstUncompletedFound) {
        status = "current";
        firstUncompletedFound = true;
      }

      return {
        id: def.id,
        name: def.name,
        desc: def.desc,
        status,
        resources: def.resources,
        hours: def.hours,
        difficulty: def.difficulty,
      };
    });
  }

  // Compute final lists
  const frontendSkills = computeSkills(frontendSkillDefinitions);
  const backendSkills = computeSkills(backendSkillDefinitions);

  // Helper to compute progress metrics
  function computeProgress(skills: SkillNode[]): number {
    if (!hasResume) return 15; // default starting template progress
    const completedCount = skills.filter((s) => s.status === "completed").length;
    return Math.max(15, Math.round((completedCount / skills.length) * 100));
  }

  const frontendProgress = computeProgress(frontendSkills);
  const backendProgress = computeProgress(backendSkills);

  // Helper to compute dynamic milestones
  function computeMilestones(
    skills: SkillNode[],
    milestoneDefs: { title: string; desc: string; skillIds: string[]; targetDate: string }[]
  ): Milestone[] {
    return milestoneDefs.map((def) => {
      const relatedNodes = skills.filter((s) => def.skillIds.includes(s.id));
      const completedNodes = relatedNodes.filter((s) => s.status === "completed");
      
      let progress = 0;
      if (relatedNodes.length > 0) {
        progress = Math.round((completedNodes.length / relatedNodes.length) * 100);
      }

      let status: "completed" | "active" | "locked" = "locked";
      if (progress === 100) {
        status = "completed";
      } else if (progress > 0 || relatedNodes.some((s) => s.status === "current")) {
        status = "active";
      }

      return {
        title: def.title,
        desc: def.desc,
        skills: relatedNodes.map((n) => n.name),
        progress,
        targetDate: def.targetDate,
        status,
      };
    });
  }

  const frontendMilestones = computeMilestones(frontendSkills, [
    {
      title: "Milestone 1: Web Interface Basics",
      desc: "Master layout markup, modern CSS grid structures, and interactive JS execution layers.",
      skillIds: ["fe-1", "fe-3"],
      targetDate: hasResume && frontendSkills[0].status === "completed" && frontendSkills[2].status === "completed" ? "Completed" : "Target: 4 weeks",
    },
    {
      title: "Milestone 2: App Infrastructure Master",
      desc: "Construct component states with compound pattern styles and type-safe interfaces.",
      skillIds: ["fe-2", "fe-4"],
      targetDate: "Target: 8 weeks",
    },
    {
      title: "Milestone 3: Production Release Grade",
      desc: "Optimize App Router server/client assets and setup continuous testing pipelines.",
      skillIds: ["fe-5", "fe-6"],
      targetDate: "Target: 12 weeks",
    },
  ]);

  const backendMilestones = computeMilestones(backendSkills, [
    {
      title: "Milestone 1: Relational DB Architect",
      desc: "Tune indexed queries and design isolated SQL tables connected to runtime routers.",
      skillIds: ["be-1", "be-2"],
      targetDate: hasResume && backendSkills[0].status === "completed" && backendSkills[1].status === "completed" ? "Completed" : "Target: 4 weeks",
    },
    {
      title: "Milestone 2: Distributed System Integrator",
      desc: "Setup high performance Redis cache pipelines and REST/gRPC client configurations.",
      skillIds: ["be-3", "be-4"],
      targetDate: "Target: 8 weeks",
    },
    {
      title: "Milestone 3: Cloud Clusters Orchestrator",
      desc: "Containerize microservices network topology and balance geo request distributions.",
      skillIds: ["be-5", "be-6"],
      targetDate: "Target: 12 weeks",
    },
  ]);

  const frontendLearningRecs = [
    {
      title: "Advanced Next.js App Router Patterns",
      provider: "Vercel Academy",
      duration: "12 hours",
      type: "Interactive Video",
      link: "https://nextjs.org/learn",
    },
    {
      title: "TypeScript for Production Engineering",
      provider: "Frontend Masters",
      duration: "18 hours",
      type: "Course Series",
      link: "https://typescriptlang.org",
    },
  ];

  const backendLearningRecs = [
    {
      title: "Designing Data-Intensive Applications",
      provider: "O'Reilly Academy",
      duration: "30 hours",
      type: "Book & Labs",
      link: "https://oreilly.com",
    },
    {
      title: "Redis Cluster & Architecture Lab",
      provider: "Redis Labs",
      duration: "10 hours",
      type: "Sandbox Lab",
      link: "https://university.redis.com",
    },
  ];

  return {
    hasResume,
    matchedTrack,
    matchedRoleName,
    frontend: {
      roleName: "Frontend Engineer",
      description: "Build premium user experiences, responsive layouts, and modern single page application architectures.",
      progress: frontendProgress,
      skills: frontendSkills,
      milestones: frontendMilestones,
      learningRecommendations: frontendLearningRecs,
    },
    backend: {
      roleName: "Backend & Systems Engineer",
      description: "Architect high-throughput databases, microservices APIs, caching rings, and cloud deployment pipelines.",
      progress: backendProgress,
      skills: backendSkills,
      milestones: backendMilestones,
      learningRecommendations: backendLearningRecs,
    },
  };
}
