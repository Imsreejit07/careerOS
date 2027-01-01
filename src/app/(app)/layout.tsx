import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/actions/auth";
import { AppShell } from "@/components/dashboard/AppShell";
import type { Profile } from "@/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  const p: Profile = profile as Profile;

  return (
    <AppShell plan={p.plan} email={p.email} fullName={p.full_name}>
      {children}
    </AppShell>
  );
}
