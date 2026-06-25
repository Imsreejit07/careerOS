import { redirect } from "next/navigation";
import { getCachedAuthUser, getCachedProfile } from "@/lib/supabase/server";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import type { Profile } from "@/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCachedAuthUser();

  // Double-check auth (middleware should have caught this, but be safe)
  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedProfile(user.id);

  // Profile should always exist (trigger creates it), but handle edge case
  const p: Profile = profile ?? {
    id: user.id,
    email: user.email || "",
    full_name: null,
    plan: "free",
    stripe_customer_id: null,
    stripe_subscription_id: null,
    lifetime_purchase_at: null,
    current_period_end: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar — hidden on mobile, shown on md+ */}
      <div className="hidden md:flex">
        <Sidebar
          plan={p.plan}
          email={p.email}
          fullName={p.full_name}
        />
      </div>

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
