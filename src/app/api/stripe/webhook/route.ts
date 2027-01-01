import { NextResponse } from "next/server";
import Stripe from "stripe";
import { parseWebhookEvent } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { invalidatePlanCache } from "@/lib/usage";
import { invalidateProfileCacheByUuid } from "@/actions/auth";

// ============================================================================
// Stripe webhook. Handles the lifecycle of Pro subscriptions + Lifetime
// one-off purchases. Uses the service-role client to bypass RLS (server-only).
// Body must be read as raw for signature verification — hence `runtime`.
// ============================================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = await parseWebhookEvent(body, signature);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();

  try {
    switch (event.type) {
      // ── Checkout completed ──────────────────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId || session.client_reference_id;
        const plan = session.metadata?.plan as "pro" | "lifetime" | undefined;
        if (!userId || !plan) break;

        if (plan === "lifetime") {
          await supabase
            .from("profiles")
            .update({
              plan: "lifetime",
              lifetime_purchase_at: new Date().toISOString(),
              stripe_customer_id: session.customer as string,
            })
            .eq("id", userId);
          invalidatePlanCache(userId);
          await invalidateProfileCacheByUuid(userId);
          track({
            event: AnalyticsEvents.UPGRADE_COMPLETED,
            userId,
            properties: { plan: "lifetime", amount: session.amount_total },
          });
        } else if (plan === "pro") {
          // Subscription details come from customer.subscription.* events
          await supabase
            .from("profiles")
            .update({
              plan: "pro",
              stripe_customer_id: session.customer as string,
            })
            .eq("id", userId);
          invalidatePlanCache(userId);
          await invalidateProfileCacheByUuid(userId);
        }
        break;
      }

      // ── Subscription created/updated (Pro) ─────────────────────────────
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const userId = sub.metadata?.userId;

        let resolvedUserId: string | undefined = userId;
        if (!resolvedUserId && customerId) {
          const { data: p } = await supabase
            .from("profiles")
            .select("id")
            .eq("stripe_customer_id", customerId)
            .single();
          resolvedUserId = p?.id;
        }
        if (!resolvedUserId) break;

        const active = sub.status === "active" || sub.status === "trialing";
        const periodEnd = sub.current_period_end
          ? new Date(sub.current_period_end * 1000).toISOString()
          : null;

        await supabase
          .from("profiles")
          .update({
            plan: active ? "pro" : "free",
            stripe_subscription_id: sub.id,
            current_period_end: periodEnd,
            stripe_customer_id: customerId,
          })
          .eq("id", resolvedUserId);

        invalidatePlanCache(resolvedUserId);
        await invalidateProfileCacheByUuid(resolvedUserId);

        if (active) {
          track({
            event: AnalyticsEvents.UPGRADE_COMPLETED,
            userId: resolvedUserId,
            properties: { plan: "pro" },
          });
        }
        break;
      }

      // ── Subscription deleted (downgrade to free) ──────────────────────
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId = sub.customer as string;
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", customerId)
          .single();
        if (!profile) break;

        await supabase
          .from("profiles")
          .update({
            plan: "free",
            stripe_subscription_id: null,
            current_period_end: null,
          })
          .eq("id", profile.id);

        invalidatePlanCache(profile.id);
        await invalidateProfileCacheByUuid(profile.id);

        track({
          event: AnalyticsEvents.SUBSCRIPTION_CANCELED,
          userId: profile.id,
          properties: { plan: "pro" },
        });
        break;
      }

      default:
        // Unhandled event type — acknowledge and move on
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Stripe webhook handler error:", err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
