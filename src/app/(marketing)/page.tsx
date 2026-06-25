"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  FileText,
  Target,
  PenLine,
  GraduationCap,
  Linkedin,
  ListTodo,
  Check,
  Zap,
  Play,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";
import { Logo } from "@/components/brand/Logo";

const FEATURES_DATA = [
  {
    icon: FileText,
    title: "Resume Analyzer",
    desc: "ATS compatibility checks, keyword optimization, and real-time score analytics.",
    color: "text-[#5ed29c]",
    badge: "ATS Check",
  },
  {
    icon: Target,
    title: "Job Match Engine",
    desc: "Map your skills directly against job descriptions to optimize match rates.",
    color: "text-emerald-400",
    badge: "Match AI",
  },
  {
    icon: PenLine,
    title: "Cover Letter Builder",
    desc: "Generate professional, context-aware cover letters customized to each role.",
    color: "text-violet-400",
    badge: "Writer",
  },
  {
    icon: GraduationCap,
    title: "Interview Prep Space",
    desc: "Immersive behavioral & technical simulations with STAR response structures.",
    color: "text-amber-400",
    badge: "Immersive",
  },
  {
    icon: Linkedin,
    title: "LinkedIn Optimizer",
    desc: "Refine headers, about cards, and expertise fields for search visibility.",
    color: "text-sky-400",
    badge: "Social AI",
  },
  {
    icon: ListTodo,
    title: "Application Tracker",
    desc: "Manage and update candidate pipelines from initial touch to job offer.",
    color: "text-rose-400",
    badge: "Pipelines",
  },
];

export default function LandingPage() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-100 font-sans relative overflow-x-hidden selection:bg-[#5ed29c]/20 selection:text-white">
      {/* 3 thin vertical grid lines spanning the entire background */}
      <div className="pointer-events-none absolute inset-0 z-10 flex justify-between px-4 md:px-12 lg:px-24">
        <div className="w-[1px] h-full bg-white/[0.04]" />
        <div className="w-[1px] h-full bg-white/[0.04] hidden md:block" />
        <div className="w-[1px] h-full bg-white/[0.04]" />
      </div>

      {/* Floating Header */}
      <header className={`sticky top-0 z-50 transition-all duration-300 border-b ${
        scrolled
          ? "border-white/[0.06] bg-[#070b0a]/75 backdrop-blur-md shadow-lg shadow-black/20"
          : "border-transparent bg-transparent backdrop-blur-none"
      }`}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="text-neutral-300 hover:text-white text-xs" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button
              size="sm"
              className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.3)] transition-all"
              asChild
            >
              <Link href="/signup">
                Get started
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center pt-10 pb-20 md:pt-16 md:pb-28 overflow-hidden">
        {/* Fullscreen Video Background */}
        <div className="absolute inset-0 z-0 select-none pointer-events-none overflow-hidden">
          <div className="absolute inset-0 z-10 bg-[radial-gradient(circle_at_center,rgba(94,210,156,0.12),transparent_45%)]" />
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          >
            <source src="/hero-bg.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#070b0a] via-[#070b0a]/65 to-[#070b0a]" />
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#070b0a] via-[#070b0a]/40 to-transparent" />
        </div>

        {/* Large Central Glow Effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-0">
          <div className="w-[500px] h-[500px] rounded-full bg-radial-gradient from-[#5ed29c]/15 via-cyan-500/5 to-transparent blur-[100px]" />
        </div>

        {/* Hero Content Area */}
        <div className="relative mx-auto max-w-5xl px-4 text-center z-20 flex flex-col items-center">
          {/* Floating Liquid Glass Card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-8"
          >
            <div className="w-[220px] h-[220px] relative flex flex-col justify-between p-5 rounded-2xl premium-glass luxury-border shadow-[0_20px_50px_rgba(0,0,0,0.5)] transform translate-y-[-10px] md:translate-y-[-20px] hover:translate-y-[-25px] transition-transform duration-500">
              <div className="text-[10px] font-bold tracking-widest text-[#5ed29c] border-b border-white/5 pb-2">
                [ AI CAREER INTELLIGENCE ]
              </div>
              <div className="space-y-3.5 my-auto text-left">
                <div>
                  <div className="text-[10px] text-neutral-400">Resume Score</div>
                  <div className="text-xl font-bold font-display flex items-baseline gap-1 text-white">
                    92% <span className="text-[10px] text-[#5ed29c]">ATS Match</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-neutral-400">Target Role</div>
                  <div className="text-xs font-semibold text-neutral-200">Software Engineer</div>
                </div>
              </div>
              <div className="text-[9px] font-bold text-center bg-white/5 border border-white/10 py-1 rounded text-neutral-300">
                Next Milestone: Interview Ready
              </div>
            </div>
          </motion.div>

          {/* Eyebrow */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mb-4"
          >
            <span className="text-[11px] font-bold tracking-widest text-[#5ed29c] bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-3.5 py-1.5 rounded-full">
              AI-POWERED CAREER OPERATING SYSTEM
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="mb-6 max-w-4xl text-4xl font-extrabold tracking-tight text-white font-sans sm:text-6xl md:text-7.5xl leading-[1.05]"
          >
            BUILD THE CAREER<br />YOU ACTUALLY WANT<span className="text-[#5ed29c]">.</span>
          </motion.h1>

          {/* Description */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="mx-auto mb-10 max-w-2xl text-sm text-neutral-400 sm:text-base md:text-lg leading-relaxed"
          >
            CareerOS helps students discover career paths, optimize resumes, prepare for interviews, and build actionable career roadmaps powered by AI.
          </motion.p>

          {/* Actions */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.8 }}
            className="flex flex-col items-center justify-center gap-4 sm:flex-row w-full max-w-md"
          >
            <Button
              size="lg"
              className="w-full sm:w-auto bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold px-8 shadow-[0_0_25px_rgba(94,210,156,0.35)] transition-all"
              asChild
            >
              <Link href="/signup">
                Start Building My Career
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto border-white/10 bg-white/5 hover:bg-white/10 text-white font-medium px-8 backdrop-blur"
              onClick={() => setDemoOpen(true)}
            >
              <Play className="mr-2 h-4 w-4 fill-white text-white" />
              Watch Demo
            </Button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 0.8 }}
            className="mt-6 text-xs text-neutral-500"
          >
            2 free analyses on every tool · No credit card required
          </motion.p>

        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="relative max-w-7xl mx-auto px-4 py-24 sm:px-6 lg:px-8 border-t border-white/[0.04] bg-[#070b0a]">
        <div className="absolute top-10 right-10 pointer-events-none">
          <div className="w-[300px] h-[300px] rounded-full bg-[#5ed29c]/5 blur-[80px]" />
        </div>

        <div className="mb-16 text-center">
          <h2 className="text-xs font-bold tracking-widest text-[#5ed29c] uppercase mb-3">PRODUCT PLATFORM</h2>
          <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-display">
            One dashboard. Six premium tools.
          </h3>
          <p className="mt-4 max-w-2xl mx-auto text-sm text-neutral-400">
            The resources you need to match, compile, and land interviews. Designed to act like a single coordinated system.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES_DATA.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <Card className="premium-glass luxury-border border-none h-full transition-transform hover:-translate-y-1 duration-300">
                <CardContent className="p-6 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex justify-between items-start mb-6">
                      <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.02] border border-white/[0.06] ${f.color}`}>
                        <f.icon className="h-5 w-5" />
                      </div>
                      <Badge className="bg-white/5 border border-white/10 text-neutral-400 text-[9px] tracking-wider uppercase font-semibold">
                        {f.badge}
                      </Badge>
                    </div>
                    <h4 className="text-base font-bold text-white mb-2">{f.title}</h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">{f.desc}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.04] flex items-center text-xs font-bold text-[#5ed29c] hover:underline cursor-pointer">
                    Configure Tool <ArrowRight className="ml-1 h-3 w-3" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Alternating Showcase Section */}
      <section className="relative max-w-7xl mx-auto px-4 py-24 sm:px-6 lg:px-8 border-t border-white/[0.04] bg-[#070b0a] space-y-32">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <div className="w-[500px] h-[500px] rounded-full bg-[#5ed29c]/5 blur-[120px]" />
        </div>

        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs font-bold tracking-widest text-[#5ed29c] uppercase mb-3">PRODUCT SHOWCASE</h2>
          <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-display">
            Interactive Workspaces Built for Speed
          </h3>
          <p className="mt-4 text-sm text-neutral-400">
            See the actual interfaces designed to optimize your resume, elevate interview ready metrics, and systemize your pipeline.
          </p>
        </div>

        {[
          {
            eyebrow: "ATS COMPATIBILITY ENGINE",
            title: "Resume Diagnostics & Scorecard",
            desc: "Understand exactly how recruiters and screening bots see your resume. Upload your PDF to compile an instant ATS compatibility score, identify formatting warnings, map missing industry-specific keywords, and follow a sequential action plan to optimize your index ranking.",
            src: "/resume_mockup.png",
            alt: "CareerOS Resume Analyzer Workspace Screenshot",
            badge: "Resume Analyzer",
          },
          {
            eyebrow: "ELITE SIMULATION SUITE",
            title: "AI Interview Practice Sandbox",
            desc: "Practice behavioral and technical drills under realistic load conditions. Record audio practice sessions evaluated live by our speech coach, solve coding challenge layouts directly from screenshots, simulate microservice architectures under load, or review concepts with flashcard study decks.",
            src: "/interview_mockup.png",
            alt: "CareerOS AI Interview Workspace Screenshot",
            badge: "Interview Prep",
          },
          {
            eyebrow: "PERSONAL BRANDING ENGINE",
            title: "LinkedIn Writer & Optimizer",
            desc: "Command your professional presence. Select from proven viral hook templates to write engaging posts, audit drafts against the algorithm, automatically scrub common AI tells, plan weekly calendars, and generate high-signal replies to grow your authority.",
            src: "/linkedin_mockup.png",
            alt: "CareerOS LinkedIn Optimizer Workspace Screenshot",
            badge: "LinkedIn Optimizer",
          },
          {
            eyebrow: "CANDIDATE PIPELINE",
            title: "Application Kanban Tracker",
            desc: "Stop tracking your applications on spreadsheets. Organise your job search with a sleek Kanban board that visualizes your pipeline from saved leads to offers. Log key contact details, follow-up timelines, and interview notes in one centralized place.",
            src: "/tracker_mockup.png",
            alt: "CareerOS Application Kanban Tracker Screenshot",
            badge: "Application Tracker",
          }
        ].map((showcase, index) => {
          const isEven = index % 2 === 0;
          return (
            <div
              key={showcase.title}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
            >
              {/* Text column */}
              <motion.div
                initial={{ opacity: 0, x: isEven ? -40 : 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.7 }}
                className={`lg:col-span-5 space-y-4 ${
                  isEven ? "lg:order-1" : "lg:order-2"
                }`}
              >
                <span className="text-[10px] font-bold tracking-widest text-[#5ed29c] uppercase bg-[#5ed29c]/10 border border-[#5ed29c]/20 px-2.5 py-1 rounded">
                  {showcase.eyebrow}
                </span>
                <h3 className="text-2xl font-bold tracking-tight text-white font-display mt-2 sm:text-3xl">
                  {showcase.title}
                </h3>
                <p className="text-xs md:text-sm text-neutral-400 leading-relaxed font-sans">
                  {showcase.desc}
                </p>
                <div className="pt-2">
                  <Button size="sm" className="bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10 text-xs" asChild>
                    <Link href="/signup">
                      Try {showcase.badge} Now <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </motion.div>

              {/* Image column */}
              <motion.div
                initial={{ opacity: 0, x: isEven ? 40 : -40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.7 }}
                className={`lg:col-span-7 ${
                  isEven ? "lg:order-2" : "lg:order-1"
                }`}
              >
                <div className="relative group/showcase overflow-hidden rounded-2xl premium-glass luxury-border bg-white/[0.01] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] border border-white/10 transition-all duration-500 hover:border-[#5ed29c]/20 hover:shadow-[0_20px_50px_rgba(94,210,156,0.06)]">
                  {/* Glow backdrop */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-[#5ed29c]/10 to-transparent rounded-2xl blur opacity-0 group-hover/showcase:opacity-100 transition duration-1000 group-hover/showcase:duration-200" />
                  
                  {/* Screenshot itself */}
                  <img
                    src={showcase.src}
                    alt={showcase.alt}
                    className="rounded-xl w-full object-cover transition-transform duration-500 group-hover/showcase:scale-[1.01]"
                  />
                </div>
              </motion.div>
            </div>
          );
        })}
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="relative max-w-7xl mx-auto px-4 py-24 sm:px-6 lg:px-8 border-t border-white/[0.04] bg-[#070b0a]">
        <div className="absolute bottom-10 left-10 pointer-events-none">
          <div className="w-[300px] h-[300px] rounded-full bg-cyan-500/5 blur-[80px]" />
        </div>

        <div className="mb-16 text-center">
          <h2 className="text-xs font-bold tracking-widest text-[#5ed29c] uppercase mb-3">MEMBERSHIPS</h2>
          <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-display">
            Simple, Transparent Pricing
          </h3>
          <p className="mt-4 max-w-2xl mx-auto text-sm text-neutral-400">
            Start completely free to score your first resume. Upgrade to unlock unlimited processing pipelines.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
          {/* Free Tier */}
          <Card className="premium-glass luxury-border border-none bg-white/[0.01] flex flex-col justify-between p-6">
            <div>
              <h4 className="text-neutral-400 text-xs font-bold tracking-wider uppercase">Free</h4>
              <p className="mt-4 flex items-baseline">
                <span className="text-4xl font-extrabold text-white tracking-tight">{formatINR(0)}</span>
              </p>
              <p className="mt-2 text-xs text-neutral-500">Perfect to test your profile scoring.</p>
              <ul className="mt-8 space-y-4 border-t border-white/5 pt-6">
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  2 free analyses per tool
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  All 6 core modules enabled
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Basic job tracker pipeline
                </li>
              </ul>
            </div>
            <Button variant="outline" className="mt-8 w-full border-white/10 hover:bg-white/5 text-white" asChild>
              <Link href="/signup">Get Started Free</Link>
            </Button>
          </Card>

          {/* Pro Tier */}
          <Card className="premium-glass border-[#5ed29c]/40 relative bg-white/[0.02] flex flex-col justify-between p-6 shadow-[0_15px_30px_rgba(94,210,156,0.05)]">
            <div className="absolute top-0 right-6 -translate-y-1/2">
              <Badge className="bg-[#5ed29c] text-[#070b0a] font-bold text-[9px] px-2.5 py-1">MOST POPULAR</Badge>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#5ed29c]" />
                <h4 className="text-[#5ed29c] text-xs font-bold tracking-wider uppercase">Pro Monthly</h4>
              </div>
              <p className="mt-4 flex items-baseline">
                <span className="text-4xl font-extrabold text-white tracking-tight">{formatINR(PRICING.proMonthly)}</span>
                <span className="text-xs text-neutral-500 ml-1">/mo</span>
              </p>
              <p className="mt-2 text-xs text-neutral-400">Unlock the complete AI engine power.</p>
              <ul className="mt-8 space-y-4 border-t border-white/5 pt-6">
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Unlimited Resume scoring & fixes
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Unlimited AI Interview Prep credits
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Tailored Cover Letters & Application tracking
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Priority learning roadmap updates
                </li>
              </ul>
            </div>
            <Button className="mt-8 w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold shadow-[0_0_15px_rgba(94,210,156,0.3)]" asChild>
              <Link href="/signup">Subscribe Pro</Link>
            </Button>
          </Card>

          {/* Lifetime Tier */}
          <Card className="premium-glass border-[#5ed29c] bg-gradient-to-br from-[#5ed29c]/5 via-white/[0.01] to-white/[0.01] flex flex-col justify-between p-6">
            <div>
              <h4 className="text-white text-xs font-bold tracking-wider uppercase">Lifetime Access</h4>
              <p className="mt-4 flex items-baseline">
                <span className="text-4xl font-extrabold text-white tracking-tight">{formatINR(PRICING.lifetime)}</span>
                <span className="text-xs text-neutral-500 ml-1.5">once</span>
              </p>
              <p className="mt-2 text-xs text-neutral-400">Buy once, use forever. No recurring charges.</p>
              <ul className="mt-8 space-y-4 border-t border-white/5 pt-6">
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Everything included in Pro forever
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  All future product additions
                </li>
                <li className="flex items-center gap-3 text-xs text-neutral-300">
                  <Check className="h-4 w-4 text-[#5ed29c]" />
                  Early access beta features
                </li>
              </ul>
            </div>
            <Button className="mt-8 w-full bg-white text-[#070b0a] hover:bg-neutral-200 font-bold" asChild>
              <Link href="/signup">Purchase Lifetime</Link>
            </Button>
          </Card>
        </div>
      </section>

      {/* CTA Footer Wrapper */}
      <section className="relative max-w-5xl mx-auto px-4 py-24 text-center z-20">
        <h3 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl font-display">
          Land your next role, systemized.
        </h3>
        <p className="mt-4 max-w-md mx-auto text-sm text-neutral-400">
          Join thousands of engineering candidates upgrading their career metrics on CareerOS.
        </p>
        <div className="mt-8">
          <Button size="lg" className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold px-8 shadow-[0_0_20px_rgba(94,210,156,0.3)]" asChild>
            <Link href="/signup">Get Started For Free</Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-white/[0.04] py-12 bg-[#070b0a]/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <Logo />
          <div className="flex gap-8 text-neutral-500 text-xs font-medium">
            <a href="#features" className="hover:text-neutral-300">Features</a>
            <a href="#pricing" className="hover:text-neutral-300">Pricing</a>
            <Link href="/login" className="hover:text-neutral-300">Login</Link>
            <Link href="/signup" className="hover:text-neutral-300">Signup</Link>
          </div>
          <div className="text-neutral-500 text-[11px]">
            © {new Date().getFullYear()} CareerOS. Crafted for elite candidates.
          </div>
        </div>
      </footer>

      {/* Immersive Video Demo Lightbox Modal */}
      <AnimatePresence>
        {demoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            onClick={() => setDemoOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="relative w-full max-w-4xl bg-[#070b0a] rounded-2xl overflow-hidden border border-white/10 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#070b0a]">
                <span className="text-xs font-bold text-neutral-400">CareerOS Walkthrough Demo</span>
                <button
                  onClick={() => setDemoOpen(false)}
                  className="text-neutral-400 hover:text-white transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="aspect-video bg-black relative">
                <img
                  src="/demo.webp"
                  alt="CareerOS Walkthrough Demo"
                  className="w-full h-full object-contain"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
