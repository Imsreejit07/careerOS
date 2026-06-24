import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Target,
  PenLine,
  GraduationCap,
  Linkedin,
  ListTodo,
  Sparkles,
  Check,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";

const FEATURES = [
  {
    icon: FileText,
    title: "Resume Analyzer",
    desc: "ATS score, health check, missing keywords, and recruiter feedback.",
    color: "text-blue-400",
  },
  {
    icon: Target,
    title: "Job Match",
    desc: "See exactly how well you fit a role and what skills to highlight.",
    color: "text-emerald-400",
  },
  {
    icon: PenLine,
    title: "Cover Letter",
    desc: "Tailored cover letters for any job in seconds.",
    color: "text-violet-400",
  },
  {
    icon: GraduationCap,
    title: "Interview Prep",
    desc: "Technical + behavioral questions, STAR examples, and prep tips.",
    color: "text-amber-400",
  },
  {
    icon: Linkedin,
    title: "LinkedIn Optimizer",
    desc: "Optimized headline, about section, and skill recommendations.",
    color: "text-sky-400",
  },
  {
    icon: ListTodo,
    title: "Application Tracker",
    desc: "Track every application from saved to offer.",
    color: "text-rose-400",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="text-lg font-bold text-gradient">
            CareerOS
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="bg-gradient-radial pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:py-28">
          <Badge variant="secondary" className="mb-5">
            <Sparkles className="h-3 w-3" />
            AI-powered career toolkit
          </Badge>
          <h1 className="mb-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Everything you need to land interviews —{" "}
            <span className="text-gradient">in one place.</span>
          </h1>
          <p className="mx-auto mb-8 max-w-xl text-base text-muted-foreground sm:text-lg">
            Resume scoring, job matching, tailored resumes, cover letters, and
            interview prep. Stop juggling 6 tabs — CareerOS does it all.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/signup">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">I have an account</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            2 free analyses on every tool · No credit card required
          </p>
        </div>
      </section>

      {/* Features grid */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <div className="mb-10 text-center">
          <h2 className="mb-2 text-2xl font-bold">
            One dashboard. Six tools.
          </h2>
          <p className="text-sm text-muted-foreground">
            The tools job seekers already pay for — combined.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="glass transition-colors hover:border-primary/30">
              <CardContent className="p-5">
                <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-card/80 ${f.color}`}>
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold text-foreground">
                  {f.title}
                </h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <div className="mb-10 text-center">
          <h2 className="mb-2 text-2xl font-bold">Simple pricing</h2>
          <p className="text-sm text-muted-foreground">
            Start free. Upgrade when you&apos;re ready.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-6">
              <h3 className="mb-1 text-sm font-semibold">Free</h3>
              <p className="mb-4 text-3xl font-bold">{formatINR(0)}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />2 analyses per tool
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />All tools included
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Application tracker
                </li>
              </ul>
              <Button variant="outline" className="mt-5 w-full" asChild>
                <Link href="/signup">Start free</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary/40">
            <CardContent className="p-6">
              <div className="mb-1 flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Pro</h3>
              </div>
              <p className="mb-4">
                <span className="text-3xl font-bold">
                  {formatINR(PRICING.proMonthly)}
                </span>
                <span className="text-sm text-muted-foreground">/mo</span>
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Unlimited everything
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Resume tailoring
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Cancel anytime
                </li>
              </ul>
              <Button variant="secondary" className="mt-5 w-full" asChild>
                <Link href="/signup">Start free → upgrade</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary bg-gradient-to-br from-primary/10 via-card to-card">
            <CardContent className="p-6">
              <Badge className="mb-2 bg-gradient-primary">Best value</Badge>
              <h3 className="mb-1 text-sm font-semibold">Lifetime</h3>
              <p className="mb-4">
                <span className="text-3xl font-bold">
                  {formatINR(PRICING.lifetime)}
                </span>
                <span className="text-sm text-muted-foreground"> once</span>
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Everything in Pro
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />Forever
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />All future features
                </li>
              </ul>
              <Button className="mt-5 w-full" asChild>
                <Link href="/signup">Start free → upgrade</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="mb-3 text-2xl font-bold">
          Land your next role faster.
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Join thousands of students and early-career pros using CareerOS.
        </p>
        <Button size="lg" asChild>
          <Link href="/signup">
            Get started free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-5xl px-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} CareerOS. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
