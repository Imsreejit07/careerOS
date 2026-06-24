"use client";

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
  Settings,
  Sparkles,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { signOut } from "@/actions/auth";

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
  { label: "LinkedIn", href: "/linkedin", icon: Linkedin },
  { label: "Tracker", href: "/tracker", icon: ListTodo },
];

interface SidebarProps {
  plan: "free" | "pro" | "lifetime";
  email: string;
  fullName?: string | null;
}

export function Sidebar({ plan, email, fullName }: SidebarProps) {
  const pathname = usePathname();

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/login";
  };

  return (
    <aside className="flex h-full w-60 flex-col border-r border-border bg-card">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Link href="/dashboard" className="text-lg font-bold text-gradient">
          CareerOS
        </Link>
      </div>

      <Separator />

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Separator />

      {/* Upgrade */}
      {plan === "free" && (
        <div className="p-3">
          <Link href="/upgrade?from=sidebar">
            <div className="flex items-center gap-2 rounded-lg bg-gradient-primary p-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:opacity-90">
              <Sparkles className="h-4 w-4" />
              <div>
                <div className="text-xs opacity-90">Free Plan</div>
                <div className="text-xs font-bold">Upgrade →</div>
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* User footer */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">
              {initials(fullName, email)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {fullName || email.split("@")[0]}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {plan !== "free" ? (
                <Badge variant="default" className="text-[10px] px-1.5 py-0">
                  {plan === "lifetime" ? "Lifetime" : "Pro"}
                </Badge>
              ) : (
                "Free plan"
              )}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground"
            onClick={handleSignOut}
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
