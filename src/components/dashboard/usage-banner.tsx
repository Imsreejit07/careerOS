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
export function UsageBanner({ usage, toolLabel = "analyses" }: UsageBannerProps) {
  if (usage.plan !== "free") return null;

  const { used, monthly_limit: limit } = usage;
  const remaining = Math.max(0, limit - used);

  if (used >= limit) {
    return (
      <div className="mb-4">
        <UpgradePrompt
          variant="banner"
          title={`You've used all ${limit} free ${toolLabel}`}
          trigger="limit_reached"
        />
      </div>
    );
  }

  return (
    <div className="mb-4 flex flex-col gap-1.5 p-3 rounded-lg border border-white/5 bg-white/[0.02] text-xs font-semibold text-neutral-300">
      <div className="flex items-center justify-between">
        <span>{remaining} of {limit} free {toolLabel} remaining</span>
        {remaining === 1 && (
          <UpgradePrompt variant="inline" trigger="nearly_exhausted" title="Upgrade to Pro" className="text-[10px]" />
        )}
      </div>
    </div>
  );
}
