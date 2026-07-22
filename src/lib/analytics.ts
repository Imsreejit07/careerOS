import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

// ============================================================================
// Analytics — server-side. Mirrors events to PostHog (via posthog-node if
// configured) and to the first-party analytics_events table.
// Client events use hooks/use-analytics.ts (PostHog JS).
// ============================================================================

let _posthog: import("posthog-node").PostHog | null = null;
async function getPosthog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return null;
  if (!_posthog) {
    const { PostHog } = await import("posthog-node");
    _posthog = new PostHog(key, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    });
  }
  return _posthog;
}

export interface TrackArgs {
  event: string;
  userId?: string;
  properties?: Record<string, unknown>;
}

/**
 * Track an event from the server. Persists to analytics_events and forwards
 * to PostHog if a key is configured. Never throws.
 */
export function track({ event, userId, properties = {} }: TrackArgs) {
  void (async () => {
    try {
      // First-party mirror (best-effort)
      const supabase = createSupabaseAdminClient();
      await supabase.from("analytics_events").insert({
        user_id: userId ?? null,
        event,
        properties: properties as unknown as Json,
      });
    } catch {
      // non-fatal
    }

    try {
      const ph = await getPosthog();
      if (ph && userId) {
        ph.capture({
          distinctId: userId,
          event,
          properties,
        });
      }
    } catch {
      // non-fatal
    }
  })();
}

export const AnalyticsEvents = {
  SIGNUP: "signup",
  RESUME_UPLOADED: "resume_uploaded",
  ANALYSIS_RUN: "analysis_run",
  ANALYSIS_VIEWED: "analysis_viewed",
  ANALYSIS_FAILED: "analysis_failed",
  UPGRADE_PROMPT_SHOWN: "upgrade_prompt_shown",
  UPGRADE_CLICKED: "upgrade_clicked",
  CHECKOUT_STARTED: "checkout_started",
  UPGRADE_COMPLETED: "upgrade_completed",
  APPLICATION_ADDED: "application_added",
  APPLICATION_STATUS_CHANGED: "application_status_changed",
  SUBSCRIPTION_CANCELED: "subscription_canceled",
} as const;
