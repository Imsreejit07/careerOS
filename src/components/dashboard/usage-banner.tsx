"use client";

import { AlertTriangle } from "lucide-react";
import { UpgradePrompt } from "@/components/shared/upgrade-prompt";
import type { UsageCheck } from "@/types";

interface UsageBannerProps {
  usage: UsageCheck;
  toolLabel?: string;
}

/**
 * Contextual usage banner for free-tier users.
 * - used >= limit → hard paywall banner.
 * - used == limit - 1 → soft warning.
 * - otherwise → subtle remaining count.
 */
export function UsageBanner({ usage, toolLabel = "uses" }: UsageBannerProps) {
  if (usage.plan !== "free") return null;

  const { used, monthly_limit: limit } = usage;

  if (used >= limit) {
    return (
      <div className="mb-4">
        <UpgradePrompt
          variant="banner"
          title={`You've used all ${limit} free ${toolLabel} this month`}
          trigger="limit_reached"
        />
      </div>
    );
  }

  if (used === limit - 1) {
    return (
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 px-4 py-2.5 text-sm">
        <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
        <span className="text-foreground">1 free use remaining this month.</span>
        <UpgradePrompt variant="inline" trigger="nearly_exhausted" />
      </div>
    );
  }

  return (
    <div className="mb-3 px-1 text-xs text-muted-foreground">
      {limit - used} free {toolLabel} remaining this month
    </div>
  );
}
