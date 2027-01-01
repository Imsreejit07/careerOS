import { getCurrentProfile } from "@/actions/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { PRICING, FREE_LIMIT_PER_TOOL } from "@/lib/constants";
import Link from "next/link";

export default async function SettingsPage() {
  const profile = await getCurrentProfile();

  if (!profile) return null;

  const planLabel =
    profile.plan === "lifetime"
      ? "Lifetime"
      : profile.plan === "pro"
        ? "Pro"
        : "Free";

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div className="border-b border-white/[0.06] pb-5">
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          Manage your Proxima account and plan.
        </p>
      </div>

      {/* Account */}
      <Card className="border border-white/[0.08] bg-[#0c1311]">
        <CardHeader className="pb-3 border-b border-white/[0.06]">
          <CardTitle className="text-sm font-semibold text-white">Account</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-neutral-400">Email</span>
            <span className="text-neutral-100 truncate">{profile.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-neutral-400">Name</span>
            <span className="text-neutral-100">{profile.full_name || "—"}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-neutral-400">Member since</span>
            <span className="font-mono text-xs text-neutral-200 tabular-nums">
              {new Date(profile.created_at).toLocaleDateString()}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Plan */}
      <Card className="border border-white/[0.08] bg-[#0c1311]">
        <CardHeader className="pb-3 border-b border-white/[0.06]">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">Plan</CardTitle>
            <span className="text-xs font-medium text-[#5ed29c]">{planLabel}</span>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {profile.plan === "free" && (
            <>
              <p className="text-sm text-neutral-400">
                Free plan includes{" "}
                <span className="text-neutral-200 font-medium tabular-nums">
                  {FREE_LIMIT_PER_TOOL}
                </span>{" "}
                fresh analyses per tool each calendar month. Cached repeats never count toward your limit.
              </p>
              <Button
                className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold text-xs h-9"
                asChild
              >
                <Link href="/upgrade?from=settings">View plans</Link>
              </Button>
            </>
          )}
          {profile.plan === "pro" && (
            <p className="text-sm text-neutral-400">
              Pro plan ·{" "}
              <span className="font-mono tabular-nums text-neutral-200">
                {formatINR(PRICING.proMonthly)}
              </span>
              /month.
              {profile.current_period_end && (
                <span>
                  {" "}
                  Renews{" "}
                  <span className="font-mono tabular-nums text-neutral-200">
                    {new Date(profile.current_period_end).toLocaleDateString()}
                  </span>
                  .
                </span>
              )}
            </p>
          )}
          {profile.plan === "lifetime" && (
            <p className="text-sm text-neutral-400">
              Lifetime access is active on your account.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Legal Links */}
      <div className="flex items-center gap-4 text-xs text-neutral-500 pt-2">
        <Link href="/privacy" className="hover:text-neutral-300 transition-colors">
          Privacy Policy
        </Link>
        <span aria-hidden="true">·</span>
        <Link href="/terms" className="hover:text-neutral-300 transition-colors">
          Terms of Service
        </Link>
      </div>
    </div>
  );
}
