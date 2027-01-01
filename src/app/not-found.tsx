import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6 border border-white/[0.08] bg-[#0c1311] rounded-2xl p-8">
        <div className="flex justify-center">
          <Logo iconOnly iconClassName="h-10 w-10" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs text-[#5ed29c] tabular-nums">404</p>
          <h1 className="font-display text-2xl font-bold text-white">
            Page not found
          </h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            This link may be outdated or the page has moved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button
            className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold"
            asChild
          >
            <Link href="/dashboard">
              <LayoutDashboard className="h-4 w-4 mr-1.5" />
              Open workspace
            </Link>
          </Button>
          <Button
            variant="outline"
            className="border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.06] text-white"
            asChild
          >
            <Link href="/">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
