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
      <div className="mx-auto max-w-md text-center animate-fade-in py-16 text-neutral-200">
        <div className="mb-6 flex h-16 w-16 mx-auto items-center justify-center rounded-full bg-[#5ed29c]/10 border border-[#5ed29c]/20">
          <Check className="h-8 w-8 text-[#5ed29c]" />
        </div>
        <h1 className="mb-2 text-xl font-bold font-display text-white">Platform Authorization Success</h1>
        <p className="mb-6 text-xs text-neutral-400 max-w-xs mx-auto">
          Your CareerOS plan is now successfully indexed. Unlimited execution is active.
        </p>
        <Button
          onClick={() => router.push("/dashboard")}
          className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs"
        >
          Return to Workspace Console
        </Button>
      </div>
    );
  }

  if (canceled) {
    toast.error("Stripe checkout cancelled.");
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
        toast.error(data.error || "Checkout redirect failed.");
        setLoading(null);
      }
    } catch {
      toast.error("Platform API error. Please re-run checkouts.");
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in text-neutral-200 px-1 py-4">
      <div className="mb-10 text-center">
        <Badge className="bg-[#5ed29c]/10 text-[#5ed29c] border border-[#5ed29c]/20 text-[9px] mb-3">
          <Sparkles className="h-3 w-3 mr-1" />
          EXCLUSIVE LEVEL CONSOLES
        </Badge>
        <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-white font-display">Upgrade Plan Levels</h1>
        <p className="text-xs text-neutral-400">
          Unlock unlimited pipelines and AI diagnostic simulations.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Pro Plan */}
        <Card className={`premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-5 ${
          preset === "pro" ? "ring-1 ring-[#5ed29c]/40" : ""
        }`}>
          <CardHeader className="p-0 pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Zap className="h-4.5 w-4.5 text-[#5ed29c]" />
              <CardTitle className="text-sm font-bold text-white font-display">Pro Plan</CardTitle>
            </div>
            <div className="mt-3">
              <span className="text-3xl font-extrabold text-white tracking-tight">
                {formatINR(PRICING.proMonthly)}
              </span>
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider ml-1">/ mo</span>
            </div>
          </CardHeader>
          <CardContent className="p-0 pt-5 text-xs">
            <ul className="mb-6 space-y-3.5">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-neutral-300">
                  <Check className="h-4 w-4 shrink-0 text-[#5ed29c]/80" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-xs"
              onClick={() => handleCheckout("pro")}
              disabled={loading !== null}
            >
              {loading === "pro" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Subscribe Pro Level"
              )}
            </Button>
            <p className="mt-2.5 text-center text-[10px] text-neutral-500">
              Cancel membership cycle anytime
            </p>
          </CardContent>
        </Card>

        {/* Lifetime Plan */}
        <Card
          className={`premium-glass border-[#5ed29c]/40 relative bg-gradient-to-br from-[#5ed29c]/5 via-white/[0.01] to-white/[0.01] rounded-2xl p-5 shadow-[0_15px_30px_rgba(94,210,156,0.04)] ${
            preset === "lifetime" ? "ring-1 ring-[#5ed29c]" : ""
          }`}
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <Badge className="bg-[#5ed29c] text-[#070b0a] font-bold text-[9px] px-2.5 py-1">BEST PLATFORM VALUE</Badge>
          </div>
          <CardHeader className="p-0 pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Inf className="h-4.5 w-4.5 text-[#5ed29c]" />
              <CardTitle className="text-sm font-bold text-white font-display">Lifetime</CardTitle>
            </div>
            <div className="mt-3">
              <span className="text-3xl font-extrabold text-white tracking-tight">
                {formatINR(PRICING.lifetime)}
              </span>
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider ml-1"> once</span>
            </div>
            <p className="text-[10px] font-bold text-[#5ed29c] mt-1.5">
              Save 80% compared to annual cycles
            </p>
          </CardHeader>
          <CardContent className="p-0 pt-5 text-xs">
            <ul className="mb-6 space-y-3.5">
              {[...PRO_FEATURES, "All future feature releases", "No recurring renewals"].map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-neutral-300">
                  <Check className="h-4 w-4 shrink-0 text-[#5ed29c]/80" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs shadow-[0_0_15px_rgba(94,210,156,0.2)]"
              onClick={() => handleCheckout("lifetime")}
              disabled={loading !== null}
            >
              {loading === "lifetime" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Purchase Lifetime Access"
              )}
            </Button>
            <p className="mt-2.5 text-center text-[10px] text-neutral-500">
              One transaction · Forever console locks
            </p>
          </CardContent>
        </Card>
      </div>

      <p className="mt-8 text-center text-[10px] text-neutral-500">
        Stripe gateway operates securely · Listed values include local currencies and tax calculations.
      </p>
    </div>
  );
}

export default function UpgradePage() {
  return (
    <Suspense fallback={
      <Card className="premium-glass bg-white/[0.01] border-none rounded-2xl p-12 flex justify-center text-xs text-neutral-400">
        <Loader2 className="h-4 w-4 animate-spin text-[#5ed29c] mr-2" /> Loading upgrade options...
      </Card>
    }>
      <UpgradeContent />
    </Suspense>
  );
}
