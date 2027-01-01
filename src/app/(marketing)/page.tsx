"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FileText,
  Target,
  PenLine,
  GraduationCap,
  Linkedin,
  ListTodo,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";
import { Logo } from "@/components/brand/Logo";

const FEATURES_DATA = [
  {
    icon: FileText,
    title: "Resume Analyzer",
    desc: "ATS compatibility checks, missing keyword mapping, and actionable bullet rewrites.",
    color: "text-[#5ed29c]",
    href: "/resume",
  },
  {
    icon: Target,
    title: "Job Match",
    desc: "Compare your experience directly against job descriptions with instant TF-IDF scoring.",
    color: "text-emerald-400",
    href: "/job-match",
  },
  {
    icon: PenLine,
    title: "Cover Letters",
    desc: "Draft focused, role-specific cover letters grounded in your actual experience.",
    color: "text-sky-400",
    href: "/cover-letter",
  },
  {
    icon: GraduationCap,
    title: "Interview Prep",
    desc: "Practice spoken answers, coding challenges, and system design scenarios under pressure.",
    color: "text-amber-400",
    href: "/interview",
  },
  {
    icon: Linkedin,
    title: "LinkedIn Optimizer",
    desc: "Refine headlines, drafts, and weekly content schedules without generic phrasing.",
    color: "text-indigo-400",
    href: "/linkedin",
  },
  {
    icon: ListTodo,
    title: "Orbit Pipeline",
    desc: "Organize every application from saved lead to offer with tasks, notes, and contacts.",
    color: "text-rose-400",
    href: "/tracker",
  },
];

const SHOWCASE_ITEMS = [
  {
    label: "Resume Diagnostics",
    title: "See how screening systems read your resume",
    desc: "Upload a PDF to get an instant ATS score, formatting flags, missing role keywords, and prioritized edits before you apply.",
    src: "/resume_mockup.png",
    alt: "Proxima Resume Analyzer workspace preview",
    cta: "Open Resume Analyzer",
    href: "/resume",
  },
  {
    label: "Interview Prep",
    title: "Rehearse technical and behavioral rounds",
    desc: "Record spoken answers for structured feedback, solve coding screenshots, walk through system design load tests, and generate tailored questions from your resume.",
    src: "/interview_mockup.png",
    alt: "Proxima Interview Prep workspace preview",
    cta: "Open Interview Prep",
    href: "/interview",
  },
  {
    label: "LinkedIn Optimizer",
    title: "Publish clear, high-signal writing",
    desc: "Structure posts with proven templates, extract hook blueprints, plan a weekly calendar, and draft thoughtful replies that sound like you.",
    src: "/linkedin_mockup.png",
    alt: "Proxima LinkedIn Optimizer workspace preview",
    cta: "Open LinkedIn Optimizer",
    href: "/linkedin",
  },
  {
    label: "Orbit Pipeline",
    title: "Replace messy spreadsheets with one pipeline",
    desc: "Move roles across stages on a clean Kanban board, filter your list view, link follow-up checklists, keep recruiter contacts organized, and export CSV anytime.",
    src: "/tracker_mockup.png",
    alt: "Proxima Orbit Pipeline application tracker preview",
    cta: "Open Orbit Pipeline",
    href: "/tracker",
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-100 font-sans relative overflow-x-hidden selection:bg-[#5ed29c]/25 selection:text-white">
      {/* Subtle architectural hairlines */}
      <div className="pointer-events-none fixed inset-0 z-0 flex justify-between px-6 md:px-14 lg:px-24">
        <div className="w-px h-full bg-white/[0.03]" />
        <div className="w-px h-full bg-white/[0.03] hidden md:block" />
        <div className="w-px h-full bg-white/[0.03]" />
      </div>

      {/* Clean 3-zone Header */}
      <header
        className={`sticky top-0 z-50 transition-colors duration-150 border-b ${
          scrolled
            ? "border-white/[0.08] bg-[#070b0a]/95"
            : "border-transparent bg-[#070b0a]/80"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="whitespace-nowrap shrink-0">
            <Logo iconClassName="h-7 w-7" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-neutral-400">
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workspaces"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Workspaces
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <Link
              href="/login"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </Link>
          </nav>

          <Button
            size="sm"
            className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold text-xs px-4 h-9 whitespace-nowrap shrink-0"
            asChild
          >
            <Link href="/signup">
              Get started
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center pt-16 pb-20 md:pt-24 md:pb-28 px-4 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 50% at 50% 25%, rgba(94, 210, 156, 0.14) 0%, rgba(16, 185, 129, 0.04) 45%, transparent 72%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-4xl text-center flex flex-col items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-8"
          >
            <Logo iconOnly iconClassName="h-14 w-14" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.5 }}
            className="font-display font-bold tracking-[-0.03em] text-white leading-[1.06] max-w-3xl"
            style={{
              fontSize: "clamp(2.5rem, 5.2vw, 4.25rem)",
              textWrap: "balance",
            }}
          >
            Your career search, focused in one workspace.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.18, duration: 0.5 }}
            className="mt-6 max-w-xl text-sm sm:text-base text-neutral-400 leading-relaxed"
          >
            Proxima scores resumes, matches job descriptions, prepares you for interviews,
            and tracks every stage inside Orbit Pipeline without slowing you down.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.45 }}
            className="mt-9 flex flex-col sm:flex-row items-center gap-3"
          >
            <Button
              size="lg"
              className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold px-7 h-11 whitespace-nowrap"
              asChild
            >
              <Link href="/signup">
                Start for free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/15 bg-white/[0.02] hover:bg-white/[0.06] text-neutral-200 px-7 h-11 whitespace-nowrap"
              asChild
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </motion.div>

          <p className="mt-5 text-xs text-neutral-500">
            2 free runs on every tool · No credit card required
          </p>

          {/* Grounded Product Metric Strip */}
          <div className="mt-14 w-full max-w-3xl grid grid-cols-3 border border-white/[0.08] rounded-2xl bg-[#0c1311]/90 divide-x divide-white/[0.08]">
            <div className="py-5 px-4 text-center">
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">6</p>
              <p className="mt-1 text-xs text-neutral-400">Integrated tools</p>
            </div>
            <div className="py-5 px-4 text-center">
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">0s</p>
              <p className="mt-1 text-xs text-neutral-400">Queue delay</p>
            </div>
            <div className="py-5 px-4 text-center">
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">CSV</p>
              <p className="mt-1 text-xs text-neutral-400">Full data export</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section
        id="features"
        className="relative z-10 max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8 border-t border-white/[0.06]"
      >
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-[#5ed29c] mb-2">Platform</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
            One workspace. Six focused tools.
          </h2>
          <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
            Every workflow shares your saved resumes, match history, and application pipeline so you never repeat yourself.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES_DATA.map((f) => (
            <Link key={f.title} href={f.href} prefetch={true} className="group block">
              <Card className="h-full border border-white/[0.08] bg-[#0c1311]/90 hover:border-[#5ed29c]/35 transition-colors duration-150">
                <CardContent className="p-6 flex flex-col justify-between h-full">
                  <div>
                    <div
                      className={`mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.08] ${f.color}`}
                    >
                      <f.icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white mb-2">
                      {f.title}
                    </h3>
                    <p className="text-sm text-neutral-400 leading-relaxed">{f.desc}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center text-xs font-medium text-neutral-300 group-hover:text-[#5ed29c] transition-colors">
                    Explore tool
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Alternating Showcase */}
      <section
        id="workspaces"
        className="relative z-10 max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8 border-t border-white/[0.06] space-y-24"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#5ed29c] mb-2">Workspaces</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
            Built for clarity and speed
          </h2>
          <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
            Inspect the interfaces that take you from resume draft to signed offer.
          </p>
        </div>

        {SHOWCASE_ITEMS.map((showcase, index) => {
          const isEven = index % 2 === 0;
          return (
            <div
              key={showcase.title}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
            >
              <div
                className={`lg:col-span-5 space-y-4 ${isEven ? "lg:order-1" : "lg:order-2"}`}
              >
                <p className="text-xs font-medium text-[#5ed29c]">{showcase.label}</p>
                <h3
                  className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white"
                  style={{ textWrap: "balance" }}
                >
                  {showcase.title}
                </h3>
                <p className="text-sm text-neutral-400 leading-relaxed">{showcase.desc}</p>
                <div className="pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white/15 bg-white/[0.02] hover:bg-white/[0.06] text-white text-xs h-9 px-4"
                    asChild
                  >
                    <Link href={showcase.href}>
                      {showcase.cta}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className={`lg:col-span-7 ${isEven ? "lg:order-2" : "lg:order-1"}`}>
                <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c1311] p-1.5">
                  <img
                    src={showcase.src}
                    alt={showcase.alt}
                    referrerPolicy="no-referrer"
                    className="rounded-xl w-full object-cover"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Pricing */}
      <section
        id="pricing"
        className="relative z-10 max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8 border-t border-white/[0.06]"
      >
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium text-[#5ed29c] mb-2">Pricing</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-[-0.025em] text-white">
            Simple, transparent plans
          </h2>
          <p className="mt-3 text-sm text-neutral-400">
            Start free on every tool. Upgrade only when you need unlimited runs.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto items-stretch">
          <Card className="border border-white/[0.08] bg-[#0c1311]/90 flex flex-col justify-between p-6">
            <div>
              <h3 className="text-sm font-semibold text-neutral-300">Free</h3>
              <p className="mt-4 flex items-baseline">
                <span className="font-mono text-4xl font-semibold text-white tabular-nums">
                  {formatINR(0)}
                </span>
              </p>
              <p className="mt-2 text-xs text-neutral-400">For getting started and testing your resume.</p>
              <ul className="mt-7 space-y-3 border-t border-white/[0.06] pt-6 text-sm text-neutral-300">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  2 free analyses per tool
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  All 6 workspace tools included
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Orbit Pipeline tracker & CSV export
                </li>
              </ul>
            </div>
            <Button
              variant="outline"
              className="mt-8 w-full border-white/15 hover:bg-white/[0.06] text-white h-10"
              asChild
            >
              <Link href="/signup">Get started free</Link>
            </Button>
          </Card>

          <Card className="border border-[#5ed29c]/45 bg-[#0e1714] flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#5ed29c]">Pro</h3>
                <span className="text-xs font-medium text-neutral-400">Most popular</span>
              </div>
              <p className="mt-4 flex items-baseline">
                <span className="font-mono text-4xl font-semibold text-white tabular-nums">
                  {formatINR(PRICING.proMonthly)}
                </span>
                <span className="text-xs text-neutral-400 ml-1.5">/month</span>
              </p>
              <p className="mt-2 text-xs text-neutral-400">For active job searches and interview sprints.</p>
              <ul className="mt-7 space-y-3 border-t border-white/[0.08] pt-6 text-sm text-neutral-200">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Unlimited resume scoring & tailoring
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Unlimited interview prep simulations
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Cover letters & LinkedIn optimizer
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Priority rate limits
                </li>
              </ul>
            </div>
            <Button
              className="mt-8 w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold h-10"
              asChild
            >
              <Link href="/signup">Start Pro</Link>
            </Button>
          </Card>

          <Card className="border border-white/[0.08] bg-[#0c1311]/90 flex flex-col justify-between p-6">
            <div>
              <h3 className="text-sm font-semibold text-white">Lifetime</h3>
              <p className="mt-4 flex items-baseline">
                <span className="font-mono text-4xl font-semibold text-white tabular-nums">
                  {formatINR(PRICING.lifetime)}
                </span>
                <span className="text-xs text-neutral-400 ml-1.5">one-time</span>
              </p>
              <p className="mt-2 text-xs text-neutral-400">Pay once and keep access across every search.</p>
              <ul className="mt-7 space-y-3 border-t border-white/[0.06] pt-6 text-sm text-neutral-300">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  Everything in Pro, forever
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  All future Proxima tools
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#5ed29c] shrink-0" />
                  No recurring charges
                </li>
              </ul>
            </div>
            <Button
              className="mt-8 w-full bg-white text-[#070b0a] hover:bg-neutral-200 font-semibold h-10"
              asChild
            >
              <Link href="/signup">Get Lifetime</Link>
            </Button>
          </Card>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 max-w-4xl mx-auto px-4 py-24 text-center border-t border-white/[0.06]">
        <h2
          className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-white"
          style={{ textWrap: "balance" }}
        >
          Ready to run a sharper search?
        </h2>
        <p className="mt-4 max-w-md mx-auto text-sm text-neutral-400">
          Create your free Proxima workspace in seconds and start organizing applications today.
        </p>
        <div className="mt-8">
          <Button
            size="lg"
            className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold px-8 h-11"
            asChild
          >
            <Link href="/signup">Create free account</Link>
          </Button>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.06] py-10 bg-[#070b0a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <Logo iconClassName="h-6 w-6" />
          <div className="flex flex-wrap justify-center gap-6 text-neutral-400 text-xs">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#workspaces" className="hover:text-white transition-colors">
              Workspaces
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/login" className="hover:text-white transition-colors">
              Sign in
            </Link>
          </div>
          <p className="text-neutral-500 text-xs">
            © {new Date().getFullYear()} Proxima
          </p>
        </div>
      </footer>
    </div>
  );
}
