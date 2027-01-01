import "server-only";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { AnalysisType, Plan, UsageCheck } from "@/types";
import { FREE_LIMIT_PER_TOOL } from "@/lib/constants";

// Short-lived bounded cache for plan lookups to avoid repeating profile queries
const PLAN_TTL_MS = 30_000;
const PLAN_CACHE_MAX = 5_000;
const planCache = new Map<string, { plan: Plan; expiresAt: number }>();

function getCachedPlan(userUuid: string): Plan | null {
  const hit = planCache.get(userUuid);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    planCache.delete(userUuid);
    return null;
  }
  return hit.plan;
}

function setCachedPlan(userUuid: string, plan: Plan): void {
  if (planCache.size >= PLAN_CACHE_MAX) {
    const oldest = planCache.keys().next().value;
    if (oldest) planCache.delete(oldest);
  }
  planCache.set(userUuid, { plan, expiresAt: Date.now() + PLAN_TTL_MS });
}

export function invalidatePlanCache(userUuid?: string): void {
  if (userUuid) {
    planCache.delete(userUuid);
    return;
  }
  planCache.clear();
}

/**
 * Server-side source of truth for whether a user can use a tool.
 * Runs plan + usage queries in parallel and accepts an optional pre-verified UUID.
 */
export async function canUseTool(
  tool: AnalysisType,
  precomputedUserUuid?: string
): Promise<UsageCheck & { reason?: string }> {
  let derivedUuid = precomputedUserUuid;
  if (!derivedUuid) {
    const { userId } = await auth();
    if (!userId) {
      return {
        allowed: false,
        used: 0,
        monthly_limit: FREE_LIMIT_PER_TOOL,
        plan: "free" as Plan,
        reason: "Not authenticated.",
      };
    }
    derivedUuid = getUuidFromClerkId(userId);
  }

  const supabase = createSupabaseAdminClient();
  const cachedPlan = getCachedPlan(derivedUuid);

  if (cachedPlan && cachedPlan !== "free") {
    return { allowed: true, used: 0, monthly_limit: 1000000, plan: cachedPlan };
  }

  // Run plan + usage count in parallel (1 round-trip instead of 2 sequential)
  const [profileRes, usageRes] = await Promise.all([
    cachedPlan
      ? Promise.resolve({ data: { plan: cachedPlan, current_period_end: null } })
      : supabase
          .from("profiles")
          .select("plan, current_period_end")
          .eq("id", derivedUuid)
          .maybeSingle(),
    supabase
      .from("usage_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", derivedUuid)
      .eq("tool", tool),
  ]);

  const plan = effectivePlan(
    ((profileRes.data?.plan as Plan) || "free"),
    profileRes.data?.current_period_end || null
  );
  setCachedPlan(derivedUuid, plan);

  if (plan !== "free") {
    return { allowed: true, used: 0, monthly_limit: 1000000, plan };
  }

  const used = usageRes.count || 0;
  return {
    allowed: used < FREE_LIMIT_PER_TOOL,
    used,
    monthly_limit: FREE_LIMIT_PER_TOOL,
    plan,
    reason:
      used >= FREE_LIMIT_PER_TOOL
        ? "Free limit reached. Upgrade to Pro for unlimited."
        : undefined,
  };
}

/**
 * Record a usage event after a successful AI run (accepts optional pre-verified UUID).
 */
export async function recordUsage(
  tool: AnalysisType,
  precomputedUserUuid?: string
): Promise<void> {
  let derivedUuid = precomputedUserUuid;
  if (!derivedUuid) {
    const { userId } = await auth();
    if (!userId) return;
    derivedUuid = getUuidFromClerkId(userId);
  }
  const supabase = createSupabaseAdminClient();
  await supabase.from("usage_events").insert({ user_id: derivedUuid, tool });
}

/**
 * Resolve effective plan, downgrading 'pro' to 'free' if subscription expired.
 */
export function effectivePlan(
  plan: Plan,
  currentPeriodEnd: string | null
): Plan {
  if (plan === "lifetime") return "lifetime";
  if (plan === "pro") {
    if (currentPeriodEnd && new Date(currentPeriodEnd) < new Date()) {
      return "free";
    }
    return "pro";
  }
  return "free";
}
