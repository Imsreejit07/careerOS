import { NextResponse } from "next/server";
import { createCheckoutSession } from "@/lib/stripe";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/actions/auth";
import type { CheckoutPlan } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const plan: CheckoutPlan = body.plan === "lifetime" ? "lifetime" : "pro";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const session = await createCheckoutSession({
      plan,
      customerEmail: user.email,
      userId: user.id,
      appUrl,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "Failed to create checkout session." },
      { status: 500 }
    );
  }
}
