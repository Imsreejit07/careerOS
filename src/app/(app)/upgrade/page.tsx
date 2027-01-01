"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";

const PRO_FEATURES = [
  "Unlimited resume analyses",
  "Unlimited job matches",
  "Unlimited cover letters",
  "Resume tailoring for every role",
  "Interview prep simulations",
  "LinkedIn optimizer",
  "Orbit Pipeline tracker & CSV export",
  "Higher burst rate limits",
];

function UpgradeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const success = searchParams.get("success") === "1";
  const canceled = searchParams.get("canceled") === "1";
  const preset = searchParams.get("plan") as "pro" | "lifetime" | null;

  useEffect(() => {
    if (canceled) {
      toast.error("Checkout canceled.");
    }
  }, [canceled]);

  if (success) {
    return (
      <div className="mx-auto max-w-md text-center animate-fade-in py-16 text-neutral-200">
        <div className="mb-6 flex h-14 w-14 mx-auto items-center justify-center rounded-full bg-[#5ed29c]/10 border border-[#5ed29c]/25">
          <Check className="h-7 w-7 text-[#5ed29c]" />
        </div>
        <h1 className="mb-2 text-xl font-bold font-display text-white">Plan Activated</h1>
        <p className="mb-6 text-sm text-neutral-400">
          Your Proxima plan is active with unlimited tool access.
        </p>
        <Button
          onClick={() => router.push("/dashboard")}
          className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold text-sm"
        >
          Back to Overview
        </Button>
      </div>
    );
  }

  async function handleCheckout() {
    toast.info("Billing coming soon", {
      description:
        "Stripe checkout is currently in sandbox mode. All beta accounts can continue using Proxima free.",
      duration: 5000,
    });
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in text-neutral-200 px-1 py-4">
      <div className="mb-10 text-center">
        <p className="text-xs font-medium text-[#5ed29c] mb-2">Plans</p>
        <h1 className="mb-2 text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white font-display">
          Upgrade Proxima
        </h1>
        <p className="text-sm text-neutral-400">
          Unlock unlimited analyses, tailoring, and higher request throughput.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 items-stretch">
        <Card
          className={`border bg-[#0c1311] rounded-2xl p-6 flex flex-col justify-between ${
            preset === "pro" ? "border-[#5ed29c]/50" : "border-white/[0.08]"
          }`}
        >
          <div>
            <CardHeader className="p-0 pb-5 border-b border-white/[0.06]">
              <CardTitle className="text-sm font-semibold text-neutral-300">Pro Monthly</CardTitle>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                  {formatINR(PRICING.proMonthly)}
                </span>
                <span className="text-xs text-neutral-400">/month</span>
              </div>
            </CardHeader>
            <CardContent className="p-0 pt-5">
              <ul className="space-y-3 text-sm text-neutral-300">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#5ed29c]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </div>
          <div className="pt-7">
            <Button
              className="w-full bg-white/[0.06] border border-white/[0.12] hover:bg-white/[0.12] text-white font-semibold h-10"
              onClick={handleCheckout}
            >
              Choose Pro
            </Button>
            <p className="mt-2.5 text-center text-xs text-neutral-500">
              Cancel anytime
            </p>
          </div>
        </Card>

        <Card
          className={`border bg-[#0e1714] rounded-2xl p-6 flex flex-col justify-between ${
            preset === "lifetime" ? "border-[#5ed29c]" : "border-[#5ed29c]/45"
          }`}
        >
          <div>
            <CardHeader className="p-0 pb-5 border-b border-white/[0.08]">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold text-[#5ed29c]">Lifetime</CardTitle>
                <span className="text-xs font-medium text-neutral-400">Best value</span>
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-semibold text-white tabular-nums">
                  {formatINR(PRICING.lifetime)}
                </span>
                <span className="text-xs text-neutral-400">one-time</span>
              </div>
              <p className="text-xs text-neutral-400 mt-1.5">
                Pay once and keep access forever
              </p>
            </CardHeader>
            <CardContent className="p-0 pt-5">
              <ul className="space-y-3 text-sm text-neutral-200">
                {[...PRO_FEATURES, "All future feature releases"].map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#5ed29c]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </div>
          <div className="pt-7">
            <Button
              className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold h-10"
              onClick={handleCheckout}
            >
              Get Lifetime Access
            </Button>
            <p className="mt-2.5 text-center text-xs text-neutral-500">
              One-time payment · No renewals
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function UpgradePage() {
  return (
    <Suspense
      fallback={
        <Card className="border border-white/[0.08] bg-[#0c1311] rounded-2xl p-12 flex justify-center text-xs text-neutral-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#5ed29c] mr-2" /> Loading plans...
        </Card>
      }
    >
      <UpgradeContent />
    </Suspense>
  );
}
