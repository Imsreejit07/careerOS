import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AnalysisType, Plan, UsageCheck } from "@/types";
import { FREE_LIMIT_PER_TOOL } from "@/lib/constants";

/**
 * Server-side source of truth for whether a user can use a tool.
 * NEVER trust client-passed plan/usage — always recompute here.
 */
export async function canUseTool(
  tool: AnalysisType
): Promise<UsageCheck & { reason?: string }> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      allowed: false,
      used: 0,
      monthly_limit: FREE_LIMIT_PER_TOOL,
      plan: "free" as Plan,
      reason: "Not authenticated.",
    };
  }

  // Compute manually from profiles + usage_events for lifetime limit
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, current_period_end")
    .eq("id", user.id)
    .single();

  const plan = effectivePlan(
    (profile?.plan as Plan) || "free",
    profile?.current_period_end || null
  );

  if (plan !== "free") {
    return { allowed: true, used: 0, monthly_limit: 1000000, plan };
  }

  const { count } = await supabase
    .from("usage_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("tool", tool);

  const used = count || 0;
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
 * Record a usage event after a successful AI run.
 */
export async function recordUsage(tool: AnalysisType): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("usage_events").insert({ user_id: user.id, tool });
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
      return "free"; // subscription lapsed
    }
    return "pro";
  }
  return "free";
}
