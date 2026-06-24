import { getCurrentProfile } from "@/actions/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { PRICING } from "@/lib/constants";
import Link from "next/link";

export default async function SettingsPage() {
  const profile = await getCurrentProfile();

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account and subscription.
        </p>
      </div>

      {/* Account */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span className="text-foreground">{profile.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Name</span>
            <span className="text-foreground">{profile.full_name || "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Member since</span>
            <span className="text-foreground">
              {new Date(profile.created_at).toLocaleDateString()}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Plan */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Subscription</CardTitle>
            <Badge variant={profile.plan === "free" ? "secondary" : "default"}>
              {profile.plan === "lifetime"
                ? "Lifetime"
                : profile.plan === "pro"
                  ? "Pro"
                  : "Free"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {profile.plan === "free" && (
            <>
              <p className="text-sm text-muted-foreground">
                You&apos;re on the Free plan with 2 uses per tool per month.
              </p>
              <Button asChild>
                <Link href="/upgrade?from=settings">Upgrade</Link>
              </Button>
            </>
          )}
          {profile.plan === "pro" && (
            <p className="text-sm text-muted-foreground">
              Pro subscription · {formatINR(PRICING.proMonthly)}/mo.
              {profile.current_period_end && (
                <span>
                  {" "}
                  Renews{" "}
                  {new Date(profile.current_period_end).toLocaleDateString()}.
                </span>
              )}
            </p>
          )}
          {profile.plan === "lifetime" && (
            <p className="text-sm text-muted-foreground">
              Lifetime access — forever. Thank you for your support.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
