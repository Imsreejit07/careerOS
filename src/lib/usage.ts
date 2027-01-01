import "server-only";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/ratelimit";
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
 * Enforces both plan quotas and burst/hourly fair-use rate limits.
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
    const rl = await checkRateLimit(derivedUuid, cachedPlan, "ai");
    if (!rl.allowed) {
      return {
        allowed: false,
        used: 0,
        monthly_limit: 1000000,
        plan: cachedPlan,
        reason: rl.reason,
      };
    }
    return { allowed: true, used: 0, monthly_limit: 1000000, plan: cachedPlan };
  }

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  // Run plan + monthly usage count in parallel (1 round-trip instead of 2 sequential)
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
      .eq("tool", tool)
      .gte("created_at", monthStart.toISOString()),
  ]);

  const plan = effectivePlan(
    ((profileRes.data?.plan as Plan) || "free"),
    profileRes.data?.current_period_end || null
  );
  setCachedPlan(derivedUuid, plan);

  // Fair-use burst protection across all tiers (protects shared AI quota)
  const rl = await checkRateLimit(derivedUuid, plan, "ai");
  if (!rl.allowed) {
    return {
      allowed: false,
      used: usageRes.count || 0,
      monthly_limit: plan === "free" ? FREE_LIMIT_PER_TOOL : 1000000,
      plan,
      reason: rl.reason,
    };
  }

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

/**
 * Lightweight cached plan lookup for rate-limiting non-quota endpoints (e.g. audio transcription).
 */
export async function getEffectivePlanForUser(userUuid: string): Promise<Plan> {
  const cached = getCachedPlan(userUuid);
  if (cached) return cached;

  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("plan, current_period_end")
    .eq("id", userUuid)
    .maybeSingle();

  const plan = effectivePlan(
    (data?.plan as Plan) || "free",
    data?.current_period_end || null
  );
  setCachedPlan(userUuid, plan);
  return plan;
}
