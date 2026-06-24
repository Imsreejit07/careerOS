"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { Check, Loader2, Sparkles, Zap, Infinity as Inf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";

const PRO_FEATURES = [
  "Unlimited resume analyses",
  "Unlimited job matches",
  "Unlimited cover letters",
  "Resume tailoring for every job",
  "Interview prep kits",
  "LinkedIn optimizer",
  "Career analytics",
  "Application tracker",
];

function UpgradeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState<"pro" | "lifetime" | null>(null);

  const from = searchParams.get("from");
  const success = searchParams.get("success") === "1";
  const canceled = searchParams.get("canceled") === "1";
  const preset = searchParams.get("plan") as "pro" | "lifetime" | null;

  if (success) {
    return (
      <div className="mx-auto max-w-md text-center animate-fade-in">
        <div className="mb-4 flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-success/15">
          <Check className="h-8 w-8 text-success" />
        </div>
        <h1 className="mb-2 text-xl font-bold">You&apos;re all set!</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Your CareerOS plan is now active. Enjoy unlimited access.
        </p>
        <Button onClick={() => router.push("/dashboard")}>
          Go to dashboard
        </Button>
      </div>
    );
  }

  if (canceled) {
    toast.error("Checkout canceled.");
  }

  async function handleCheckout(plan: "pro" | "lifetime") {
    setLoading(plan);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error || "Failed to start checkout.");
        setLoading(null);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <div className="mb-8 text-center">
        <Badge variant="default" className="mb-3">
          <Sparkles className="h-3 w-3" />
          Limited time
        </Badge>
        <h1 className="mb-2 text-2xl font-bold">Unlock CareerOS</h1>
        <p className="text-sm text-muted-foreground">
          Unlimited tools to land your next role — faster.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Pro plan */}
        <Card className={preset === "pro" ? "border-primary" : ""}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Pro</CardTitle>
            </div>
            <div className="mt-2">
              <span className="text-3xl font-bold">
                {formatINR(PRICING.proMonthly)}
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="mb-5 space-y-2">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 shrink-0 text-success" />
                  <span className="text-foreground/90">{f}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full"
              variant="secondary"
              onClick={() => handleCheckout("pro")}
              disabled={loading !== null}
            >
              {loading === "pro" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Subscribe with Pro"
              )}
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Cancel anytime
            </p>
          </CardContent>
        </Card>

        {/* Lifetime plan */}
        <Card
          className={`relative border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card ${
            preset === "lifetime" ? "ring-2 ring-primary" : ""
          }`}
        >
          <div className="absolute -top-3 left-1/2 -translate-x-1/2">
            <Badge className="bg-gradient-primary">Best value</Badge>
          </div>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Inf className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">Lifetime</CardTitle>
            </div>
            <div className="mt-2">
              <span className="text-3xl font-bold">
                {formatINR(PRICING.lifetime)}
              </span>
              <span className="text-sm text-muted-foreground"> one-time</span>
            </div>
            <p className="text-xs text-success">
              Save 80% vs 1 year of Pro
            </p>
          </CardHeader>
          <CardContent>
            <ul className="mb-5 space-y-2">
              {[...PRO_FEATURES, "All future features", "No recurring charges"].map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 shrink-0 text-success" />
                  <span className="text-foreground/90">{f}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full"
              onClick={() => handleCheckout("lifetime")}
              disabled={loading !== null}
            >
              {loading === "lifetime" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>Get Lifetime Access</>
              )}
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              One payment · Forever
            </p>
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Secure checkout via Stripe. Prices in INR.
      </p>
    </div>
  );
}

export default function UpgradePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>}>
      <UpgradeContent />
    </Suspense>
  );
}
