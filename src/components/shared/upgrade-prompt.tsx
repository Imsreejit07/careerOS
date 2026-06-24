"use client";

import Link from "next/link";
import { Sparkles, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";

interface UpgradePromptProps {
  variant?: "card" | "banner" | "inline";
  title?: string;
  description?: string;
  className?: string;
  trigger?: string; // analytics source, e.g. "after_analysis"
}

/**
 * The recurring "Unlock Unlimited CareerOS" conversion surface.
 * Appears after analyses, in dashboard, and on hitting limits.
 */
export function UpgradePrompt({
  variant = "card",
  title = "Unlock Unlimited CareerOS",
  description = "Unlimited analyses, resume tailoring, cover letters, interview prep, and full analytics — forever.",
  className,
  trigger,
}: UpgradePromptProps) {
  const upgradeHref = trigger ? `/upgrade?from=${trigger}` : "/upgrade";

  if (variant === "banner") {
    return (
      <Link
        href={upgradeHref}
        className={cn(
          "group flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm transition-colors hover:bg-primary/10",
          className
        )}
      >
        <span className="flex items-center gap-2 text-foreground">
          <Sparkles className="h-4 w-4 text-primary" />
          {title}
        </span>
        <span className="text-primary group-hover:underline">
          From {formatINR(PRICING.lifetime)} lifetime →
        </span>
      </Link>
    );
  }

  if (variant === "inline") {
    return (
      <Link
        href={upgradeHref}
        className={cn(
          "inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline",
          className
        )}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {title}
      </Link>
    );
  }

  return (
    <Card
      className={cn(
        "relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card p-6",
        className
      )}
    >
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
            <Sparkles className="h-4 w-4 text-primary-foreground" />
          </div>
          <h3 className="text-base font-semibold">{title}</h3>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">{description}</p>
        <ul className="mb-5 space-y-2 text-sm">
          {[
            "Unlimited resume analyses & job matches",
            "AI resume tailoring for every application",
            "Cover letters + interview prep on demand",
            "Career analytics + application tracker",
          ].map((f) => (
            <li key={f} className="flex items-center gap-2">
              <Check className="h-4 w-4 text-success" />
              <span className="text-foreground/90">{f}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild size="default">
            <Link href={`${upgradeHref}&plan=lifetime`}>
              Lifetime · {formatINR(PRICING.lifetime)}
            </Link>
          </Button>
          <Button asChild size="default" variant="secondary">
            <Link href={`${upgradeHref}&plan=pro`}>
              Pro · {formatINR(PRICING.proMonthly)}/mo
            </Link>
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          One-time payment. No recurring charges. Used by 1000s of job seekers.
        </p>
      </div>
    </Card>
  );
}
