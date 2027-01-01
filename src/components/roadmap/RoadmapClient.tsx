"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  BookOpen,
  Lock,
  CheckCircle2,
  Play,
  Info,
  Sparkles,
  Trophy,
  Activity,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RoadmapResponse } from "@/actions/roadmap";

interface SkillNode {
  id: string;
  name: string;
  desc: string;
  status: "completed" | "current" | "locked";
  resources: string[];
  hours: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
}

interface RoadmapClientProps {
  initialData: RoadmapResponse;
}

export function RoadmapClient({ initialData }: RoadmapClientProps) {
  const [activeRole, setActiveRole] = useState<"frontend" | "backend">(initialData.matchedTrack);
  const [selectedNode, setSelectedNode] = useState<SkillNode | null>(
    initialData[activeRole].skills.find((s) => s.status === "current") || null
  );

  const roadmap = initialData[activeRole];

  // Update selected node when active tab toggles
  const handleTabChange = (role: "frontend" | "backend") => {
    setActiveRole(role);
    setSelectedNode(initialData[role].skills.find((s) => s.status === "current") || null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 animate-fade-in text-neutral-200 px-1 relative pb-20">
      {/* Lightweight Ambient Radial Backgrounds */}
      <div
        className="pointer-events-none absolute top-0 left-1/4 h-[360px] w-[360px] -translate-x-1/2 rounded-full z-0"
        style={{ background: "radial-gradient(circle, rgba(94, 210, 156, 0.08) 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-[320px] w-[320px] rounded-full z-0"
        style={{ background: "radial-gradient(circle, rgba(6, 182, 212, 0.07) 0%, transparent 70%)" }}
      />

      {/* Warning/Info Banner if no resume has been uploaded */}
      {!initialData.hasResume && (
        <div className="p-4 rounded-xl border border-[#5ed29c]/20 bg-[#5ed29c]/5 text-xs text-neutral-300 flex items-start gap-3 z-10 relative">
          <Info className="h-4 w-4 text-[#5ed29c] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white block mb-0.5">Personalize Your Roadmap</span>
            To unlock your dynamic roadmap matching your unique background, please upload your resume in the{" "}
            <Link href="/resume" className="text-[#5ed29c] font-bold hover:underline">
              Resume workspace
            </Link>
            . Currently displaying default templates.
          </div>
        </div>
      )}

      {/* Header and Goal Switcher */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between z-10 relative">
        <div className="space-y-1">
          {initialData.hasResume ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
                PERSONALIZED ROADMAP
              </span>
              <Badge className="bg-white/5 border border-white/10 text-neutral-300 font-semibold text-[10px] py-0.5 px-2">
                Matched Role: {initialData.matchedRoleName}
              </Badge>
            </div>
          ) : (
            <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
              TARGET STRATEGY PLANNERS
            </span>
          )}
          <h1 className="text-2xl font-extrabold tracking-tight text-white font-display mt-2">
            Career Roadmaps
          </h1>
          <p className="text-xs text-neutral-400">
            Track and master engineering requirements with interactive skill trees.
          </p>
        </div>

        {/* Dynamic target role switches */}
        <div className="flex items-center gap-1 bg-white/5 border border-white/10 p-0.5 rounded-xl self-start md:self-auto">
          <button
            onClick={() => handleTabChange("frontend")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeRole === "frontend"
                ? "bg-[#5ed29c] text-[#070b0a] shadow-[0_0_15px_rgba(94,210,156,0.25)]"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            Frontend Engine {initialData.matchedTrack === "frontend" && initialData.hasResume && "🎯"}
          </button>
          <button
            onClick={() => handleTabChange("backend")}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeRole === "backend"
                ? "bg-[#5ed29c] text-[#070b0a] shadow-[0_0_15px_rgba(94,210,156,0.25)]"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            Backend & Systems {initialData.matchedTrack === "backend" && initialData.hasResume && "🎯"}
          </button>
        </div>
      </div>

      {/* Grid of details: Progress scorecard, Skill Tree, detail side panels */}
      <div className="grid gap-6 lg:grid-cols-3 z-10 relative">
        {/* Left 2-Columns: Skill Tree Visualization & Roadmap */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-4 border-b border-white/5 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-white uppercase tracking-wider font-display">
                  {roadmap.roleName} Skill Tree
                </CardTitle>
                <CardDescription className="text-neutral-400 text-xs mt-1">
                  {roadmap.description}
                </CardDescription>
              </div>
              <div className="text-right shrink-0">
                <span className="text-lg font-extrabold text-white tracking-tight">{roadmap.progress}%</span>
                <span className="text-[10px] text-neutral-500 block">Progress</span>
              </div>
            </CardHeader>

            <CardContent className="p-0 pt-6">
              {/* Visual Connected Tree Logic */}
              <div className="space-y-6 relative">
                {roadmap.skills.map((node, index) => {
                  const isLast = index === roadmap.skills.length - 1;
                  return (
                    <div key={node.id} className="relative flex items-start gap-4">
                      {/* Connection Line */}
                      {!isLast && (
                        <div
                          className={`absolute left-5.5 top-11 bottom-[-24px] w-[1px] ${
                            node.status === "completed"
                              ? "bg-gradient-to-b from-[#5ed29c] to-white/10"
                              : "bg-white/5 border-dashed border-l"
                          }`}
                        />
                      )}

                      {/* Icon status indicator */}
                      <button
                        onClick={() => setSelectedNode(node)}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition duration-300 ${
                          node.status === "completed"
                            ? "bg-[#5ed29c]/10 border border-[#5ed29c]/35 text-[#5ed29c]"
                            : node.status === "current"
                              ? "bg-[#5ed29c] border border-[#5ed29c] text-[#070b0a] shadow-[0_0_20px_rgba(94,210,156,0.35)] animate-pulse"
                              : "bg-white/[0.01] border border-white/10 text-neutral-500"
                        }`}
                      >
                        {node.status === "completed" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : node.status === "current" ? (
                          <Activity className="h-5 w-5" />
                        ) : (
                          <Lock className="h-4.5 w-4.5" />
                        )}
                      </button>

                      {/* Text Node details */}
                      <div
                        onClick={() => setSelectedNode(node)}
                        className={`flex-1 p-3.5 rounded-xl border transition-all cursor-pointer ${
                          selectedNode?.id === node.id
                            ? "bg-white/[0.04] border-[#5ed29c]/40"
                            : "bg-white/[0.005] border-white/5 hover:border-white/10 hover:bg-white/[0.01]"
                        }`}
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="text-xs font-bold text-white leading-none">{node.name}</h4>
                          <div className="flex items-center gap-1.5">
                            <Badge className="bg-white/5 text-neutral-400 text-[8px] font-mono tracking-wider font-semibold border border-white/10 uppercase scale-90">
                              {node.difficulty}
                            </Badge>
                            <Badge
                              className={`text-[8px] font-bold uppercase tracking-wider py-0.5 border-none ${
                                node.status === "completed"
                                  ? "bg-[#5ed29c]/15 text-[#5ed29c]"
                                  : node.status === "current"
                                    ? "bg-[#5ed29c] text-[#070b0a]"
                                    : "bg-white/5 text-neutral-500"
                              }`}
                            >
                              {node.status}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-[11px] text-neutral-400 leading-normal mt-2">
                          {node.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right 1-Column Side Panel: Selected Node Details & Recommended Learning */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {selectedNode ? (
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="premium-glass luxury-border rounded-2xl bg-white/[0.01] border-none p-5 space-y-4"
              >
                <div className="flex justify-between items-start border-b border-white/5 pb-3">
                  <div>
                    <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest font-mono">
                      NODE ATTRIBUTES
                    </span>
                    <h3 className="text-sm font-bold text-white mt-1">{selectedNode.name}</h3>
                  </div>
                  <button
                    onClick={() => setSelectedNode(null)}
                    className="text-neutral-500 hover:text-white text-xs font-bold"
                  >
                    Close
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest block">Summary Outline</span>
                    <p className="text-neutral-300 leading-relaxed mt-1">{selectedNode.desc}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="bg-white/[0.01] border border-white/5 p-2.5 rounded-xl">
                      <span className="text-[8px] font-bold text-neutral-500 uppercase block">Estimated Effort</span>
                      <span className="text-white font-bold block mt-1 font-mono">{selectedNode.hours} hrs</span>
                    </div>
                    <div className="bg-white/[0.01] border border-white/5 p-2.5 rounded-xl">
                      <span className="text-[8px] font-bold text-neutral-500 uppercase block">Complexity</span>
                      <span className="text-white font-bold block mt-1">{selectedNode.difficulty}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest block">Reference Syllabus Docs</span>
                    <ul className="space-y-1.5 mt-2">
                      {selectedNode.resources.map((res, i) => (
                        <li key={i} className="flex items-center gap-2 text-neutral-400">
                          <BookOpen className="h-3.5 w-3.5 text-[#5ed29c]" />
                          <span className="truncate">{res}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selectedNode.status !== "completed" && (
                    <Button className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.2)]">
                      <Play className="h-3.5 w-3.5 fill-current mr-1.5" /> Start Learning Node
                    </Button>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty-node"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="premium-glass luxury-border rounded-2xl bg-white/[0.01] border-none p-5 flex flex-col items-center justify-center text-center py-10"
              >
                <Compass className="h-8 w-8 text-neutral-500 mb-2.5" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Inspect Skill Details</h3>
                <p className="text-[11px] text-neutral-500 mt-1 max-w-[200px] leading-normal">
                  Select any skill node on the tree planner to pull dynamic requirements logs.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Milestone Cards */}
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-3 border-b border-white/5 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#5ed29c]" /> ACTIVE MILESTONES
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-4 space-y-4">
              {roadmap.milestones.map((ms, i) => (
                <div key={i} className="text-xs border-b border-white/5 pb-3.5 last:border-none last:pb-0">
                  <div className="flex justify-between items-center">
                    <h5 className="font-bold text-white truncate">{ms.title}</h5>
                    <span className="text-[9px] text-neutral-500 font-mono shrink-0">{ms.targetDate}</span>
                  </div>
                  <p className="text-[10.5px] text-neutral-400 mt-1 leading-snug">{ms.desc}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1 bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#5ed29c] h-1.5 rounded-full"
                        style={{ width: `${ms.progress}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono text-neutral-500 shrink-0">{ms.progress}%</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* AI Learning Recommendations */}
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] p-5 rounded-2xl">
            <CardHeader className="p-0 pb-3 border-b border-white/5">
              <CardTitle className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#5ed29c]" /> AI SYLLABUS DRILLS
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-4 space-y-3.5">
              {roadmap.learningRecommendations.map((course, idx) => (
                <a
                  key={idx}
                  href={course.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 rounded-xl bg-white/[0.005] hover:bg-white/[0.02] border border-white/5 transition"
                >
                  <div className="flex justify-between items-start">
                    <h5 className="text-xs font-bold text-white truncate">{course.title}</h5>
                    <ArrowRight className="h-3.5 w-3.5 text-neutral-500" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-400 mt-2 font-mono">
                    <span>{course.provider}</span>
                    <span>{course.duration}</span>
                  </div>
                </a>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
