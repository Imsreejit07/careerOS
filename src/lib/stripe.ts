import Stripe from "stripe";

// ============================================================================
// Stripe singleton + helpers for checkout sessions and webhook handling.
// ============================================================================

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  if (!_stripe) _stripe = new Stripe(key, { apiVersion: "2024-12-18.acacia" as Stripe.LatestApiVersion });
  return _stripe;
}

export type CheckoutPlan = "pro" | "lifetime";

export function priceIdFor(plan: CheckoutPlan): string {
  const id =
    plan === "pro"
      ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO
      : process.env.NEXT_PUBLIC_STRIPE_PRICE_LIFETIME;
  if (!id) throw new Error(`Missing Stripe price id for plan "${plan}".`);
  return id;
}

/**
 * Create a Stripe Checkout session. For 'pro' → subscription mode.
 * For 'lifetime' → payment mode (one-off).
 */
export async function createCheckoutSession(args: {
  plan: CheckoutPlan;
  customerEmail: string;
  userId: string;
  appUrl: string;
}): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  const { plan, customerEmail, userId, appUrl } = args;

  // Reuse or create a customer
  const customers = await stripe.customers.list({
    email: customerEmail,
    limit: 1,
  });
  const customer =
    customers.data[0] ??
    (await stripe.customers.create({
      email: customerEmail,
      metadata: { userId },
    }));

  const mode: Stripe.Checkout.SessionCreateParams.Mode =
    plan === "pro" ? "subscription" : "payment";

  return stripe.checkout.sessions.create({
    mode,
    customer: customer.id,
    line_items: [{ price: priceIdFor(plan), quantity: 1 }],
    success_url: `${appUrl}/upgrade?success=1`,
    cancel_url: `${appUrl}/upgrade?canceled=1`,
    client_reference_id: userId,
    metadata: { userId, plan },
    allow_promotion_codes: true,
  });
}

/**
 * Update a profile after a successful checkout. Called from the webhook.
 */
export async function parseWebhookEvent(
  payload: string | Buffer,
  signature: string
): Promise<Stripe.Event> {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not set.");
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    secret
  );
}
