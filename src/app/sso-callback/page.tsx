"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

function SSOCallbackInner() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <p className="text-sm text-neutral-400">
        Authentication is not configured.
      </p>
    );
  }
  return (
    <AuthenticateWithRedirectCallback
      signUpForceRedirectUrl="/dashboard"
      signInForceRedirectUrl="/dashboard"
      signUpUrl="/signup"
      signInUrl="/login"
    />
  );
}

export default function SSOCallbackPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070b0a]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#5ed29c]" />
        <p className="text-sm text-neutral-400">Signing you in…</p>
      </div>
      <Suspense fallback={null}>
        <SSOCallbackInner />
      </Suspense>
    </div>
  );
}
