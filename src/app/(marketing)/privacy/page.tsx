import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Proxima collects, stores, and protects your data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-200">
      <header className="border-b border-white/[0.06] bg-[#070b0a]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <Logo iconClassName="h-7 w-7" />
          </Link>
          <Link
            href="/"
            className="text-xs text-neutral-400 hover:text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-8">
        <div className="space-y-2 border-b border-white/[0.08] pb-6">
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-neutral-400">
            Last updated: January 2027
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-neutral-300">
          <h2 className="font-display text-lg font-semibold text-white">1. Information We Collect</h2>
          <p>
            When you create a Proxima account, we collect your name, email address, and authentication identifiers through our authentication provider. When you use Proxima workspaces, we store the resumes, job descriptions, analysis reports, interview practice inputs, and Orbit Pipeline application records you submit.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-neutral-300">
          <h2 className="font-display text-lg font-semibold text-white">2. How We Use Your Data</h2>
          <p>
            We use your information strictly to operate Proxima: authenticate your session, generate resume and interview feedback, cache repeated requests to reduce latency and rate limits, maintain your Orbit Pipeline tracker, and send essential account notifications. We do not sell your personal information or resume content to third parties.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-neutral-300">
          <h2 className="font-display text-lg font-semibold text-white">3. Service Providers</h2>
          <p>
            Proxima relies on vetted cloud infrastructure for authentication, database and private file storage, AI analysis processing, and optional email delivery. Uploaded resumes and generated reports are scoped privately to your account.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-neutral-300">
          <h2 className="font-display text-lg font-semibold text-white">4. Data Control & Deletion</h2>
          <p>
            You can export your Orbit Pipeline applications to CSV and delete uploaded resumes or tracked entries directly inside the app at any time. To request full account and data deletion, contact the workspace administrator using the email address associated with your account.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-neutral-300">
          <h2 className="font-display text-lg font-semibold text-white">5. Security</h2>
          <p>
            All traffic is encrypted in transit over HTTPS. Server-side API credentials never leave the server, protected routes enforce authentication, and database access is scoped to your account ID.
          </p>
        </section>
      </main>
    </div>
  );
}
