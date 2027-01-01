"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error.digest || error.message);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#070b0a] text-neutral-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6 border border-white/[0.08] bg-[#0c1311] rounded-2xl p-8">
        <div className="flex justify-center">
          <Logo iconOnly iconClassName="h-10 w-10" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-xl font-semibold text-white">
            Something went wrong
          </h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            An unexpected error interrupted this page. You can retry the action or return to the workspace.
          </p>
          {error.digest && (
            <p className="font-mono text-[11px] text-neutral-500 pt-1">
              Ref: {error.digest}
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button
            onClick={reset}
            className="bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold"
          >
            <RotateCcw className="h-4 w-4 mr-1.5" />
            Try again
          </Button>
          <Button
            variant="outline"
            className="border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.06] text-white"
            asChild
          >
            <Link href="/">
              <Home className="h-4 w-4 mr-1.5" />
              Back home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
