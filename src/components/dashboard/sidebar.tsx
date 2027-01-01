"use client";

import { useState, memo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Target,
  PenLine,
  GraduationCap,
  Linkedin,
  ListTodo,
  Sparkles,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowRight,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useClerk } from "@clerk/nextjs";
import { Logo } from "@/components/brand/Logo";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Resume", href: "/resume", icon: FileText },
  { label: "Job Match", href: "/job-match", icon: Target },
  { label: "Cover Letter", href: "/cover-letter", icon: PenLine },
  { label: "Interview Prep", href: "/interview", icon: GraduationCap },
  { label: "Roadmap", href: "/career-roadmap", icon: Compass },
  { label: "LinkedIn", href: "/linkedin", icon: Linkedin },
  { label: "Tracker", href: "/tracker", icon: ListTodo },
];

interface SidebarProps {
  plan: "free" | "pro" | "lifetime";
  email: string;
  fullName?: string | null;
  onNavigate?: () => void;
}

function ClerkSignOutButton() {
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ redirectUrl: "/login" });
    } catch {
      window.location.href = "/login";
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={signingOut}
      className="h-7 w-7 text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
      onClick={handleSignOut}
      title="Sign out"
    >
      <LogOut className="h-3.5 w-3.5" />
    </Button>
  );
}

export const Sidebar = memo(function Sidebar({
  plan,
  email,
  fullName,
  onNavigate,
}: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "relative flex h-full flex-col border-r border-white/[0.06] bg-[#0a100e] text-neutral-200 select-none overflow-hidden group/sidebar transition-[width] duration-150 ease-out",
        collapsed ? "w-[76px]" : "w-[240px]"
      )}
    >
      {/* Collapse/Expand Toggle Button */}
      {!onNavigate && (
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "absolute z-50 flex h-5 w-5 items-center justify-center rounded border border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10 transition-colors",
            collapsed
              ? "left-1/2 top-[22px] -translate-x-1/2 opacity-0 group-hover/sidebar:opacity-100"
              : "right-2.5 top-[22px] opacity-60 hover:opacity-100"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </button>
      )}

      {/* Logo Header */}
      <div className="flex h-16 items-center px-4 overflow-hidden relative shrink-0">
        {collapsed ? (
          <div className="flex justify-center w-full">
            <Logo iconOnly iconClassName="h-7 w-7" />
          </div>
        ) : (
          <Logo iconClassName="h-7 w-7" />
        )}
      </div>

      <Separator className="bg-white/[0.05]" />

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={onNavigate}
              className={cn(
                "group flex items-center rounded-xl p-2.5 text-xs font-semibold tracking-wide transition-colors duration-100 relative overflow-hidden",
                isActive
                  ? "bg-[#5ed29c]/10 text-white font-bold"
                  : "text-neutral-400 hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/4 bottom-1/4 w-[3px] bg-[#5ed29c] rounded-r" />
              )}

              <item.icon
                className={cn(
                  "h-4.5 w-4.5 shrink-0",
                  isActive
                    ? "text-[#5ed29c]"
                    : "text-neutral-400 group-hover:text-white",
                  !collapsed && "mr-3"
                )}
              />

              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-white/[0.05]" />

      {/* Upgrade Banner */}
      {plan === "free" && !collapsed && (
        <div className="p-4 shrink-0">
          <Link href="/upgrade?from=sidebar" prefetch={true} onClick={onNavigate}>
            <div className="flex flex-col gap-2 rounded-xl bg-gradient-to-br from-[#5ed29c]/15 via-[#5ed29c]/5 to-transparent border border-[#5ed29c]/25 p-4 text-left hover:border-[#5ed29c]/50 transition-colors duration-150">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5ed29c]">
                <Sparkles className="h-4 w-4" />
                <span>Free Tier Account</span>
              </div>
              <p className="text-[10px] text-neutral-400 leading-normal">
                Upgrade to unlock infinite AI queries & resume tailors.
              </p>
              <div className="text-[11px] font-bold text-white mt-1 flex items-center gap-1">
                Go Premium <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </Link>
        </div>
      )}

      {plan === "free" && collapsed && (
        <div className="p-3 flex justify-center shrink-0">
          <Link href="/upgrade?from=sidebar" title="Upgrade account" prefetch={true}>
            <div className="h-9 w-9 rounded-xl bg-[#5ed29c]/10 flex items-center justify-center text-[#5ed29c] hover:bg-[#5ed29c]/20 transition-colors">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
          </Link>
        </div>
      )}

      {/* User Footer Profile */}
      <div className="border-t border-white/[0.05] p-4 bg-white/[0.01] shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-8 w-8 border border-white/10 shrink-0">
              <AvatarFallback className="text-xs bg-white/5 text-[#5ed29c] font-bold">
                {initials(fullName, email)}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white leading-none">
                  {fullName || email.split("@")[0] || "Account"}
                </p>
                <div className="truncate text-[10px] text-neutral-400 mt-1">
                  {plan !== "free" ? (
                    <Badge className="bg-[#5ed29c] text-[#070b0a] font-bold text-[8px] px-1 py-0 border-none">
                      {plan === "lifetime" ? "Lifetime" : "Pro"}
                    </Badge>
                  ) : (
                    "Free plan"
                  )}
                </div>
              </div>
            )}
          </div>
          {!collapsed && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && (
            <ClerkSignOutButton />
          )}
        </div>
      </div>
    </aside>
  );
});
