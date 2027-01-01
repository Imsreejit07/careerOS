"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TopbarProps {
  onMobileMenuToggle?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/resume": "Resume Analyzer",
  "/resume/tailor": "Resume Tailoring",
  "/job-match": "Job Match",
  "/cover-letter": "Cover Letters",
  "/interview": "Interview Prep",
  "/career-roadmap": "Roadmap",
  "/linkedin": "LinkedIn Optimizer",
  "/tracker": "Orbit Pipeline",
  "/upgrade": "Upgrade",
  "/settings": "Settings",
};

function getSectionLabel(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith("/resume/")) return "Resume Report";
  const match = Object.keys(ROUTE_TITLES).find((p) => pathname.startsWith(p + "/"));
  return match ? ROUTE_TITLES[match] : "Workspace";
}

export function Topbar({ onMobileMenuToggle }: TopbarProps) {
  const pathname = usePathname();
  const section = getSectionLabel(pathname);

  return (
    <header className="flex h-14 items-center justify-between border-b border-white/[0.06] bg-[#0a100e] px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          className="h-9 w-9 md:hidden text-neutral-300 hover:text-white"
          onClick={onMobileMenuToggle}
        >
          <Menu className="h-4 w-4" />
        </Button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
          <Link
            href="/dashboard"
            className="text-neutral-500 hover:text-neutral-300 transition-colors whitespace-nowrap shrink-0"
          >
            Proxima
          </Link>
          <span className="text-neutral-600" aria-hidden="true">/</span>
          <span className="font-medium text-neutral-100 truncate">{section}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant="outline"
          size="sm"
          className="hidden sm:inline-flex h-8 border-white/[0.1] bg-white/[0.02] hover:bg-white/[0.06] text-xs text-neutral-200 whitespace-nowrap shrink-0"
          asChild
        >
          <Link href="/tracker">
            <Plus className="h-3.5 w-3.5 mr-1.5" />
            Track role
          </Link>
        </Button>
      </div>
    </header>
  );
}
