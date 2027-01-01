"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { Logo } from "@/components/brand/Logo";
import { useSignUp } from "@clerk/nextjs/legacy";

function SignupForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { isLoaded, signUp, setActive } = useSignUp();

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/sso-callback");
  }, [router]);
  const [mode, setMode] = useState<"signup" | "verify">("signup");
  const [emailAddress, setEmailAddress] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);

    const fd = new FormData(e.currentTarget);

    try {
      if (mode === "signup") {
        const fullName = fd.get("fullName") as string;
        const email = fd.get("email") as string;
        const password = fd.get("password") as string;

        const nameParts = fullName.trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || "";

        await signUp.create({
          emailAddress: email,
          password,
          firstName,
          lastName,
        });

        await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        setEmailAddress(email);
        setMode("verify");
        toast.success("Verification token dispatched to your inbox!");
      } else if (mode === "verify") {
        const code = fd.get("code") as string;
        const completeSignUp = await signUp.attemptEmailAddressVerification({
          code,
        });

        if (completeSignUp.status === "complete") {
          await setActive({ session: completeSignUp.createdSessionId });
          toast.success("Account successfully created and session authorized!");
          router.push("/dashboard");
        } else {
          toast.error("Verification could not be authorized.");
        }
      }
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message: string }[]; message?: string };
      toast.error(clerkError.errors?.[0]?.message || clerkError.message || "An enrollment error occurred.");
    } finally {
      setLoading(false);
    }
  }

  const handleGoogleSignUp = async () => {
    if (!isLoaded || googleLoading) return;
    setGoogleLoading(true);
    try {
      await signUp.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/dashboard",
      });
    } catch (err: unknown) {
      setGoogleLoading(false);
      const errorMsg = err instanceof Error ? err.message : "An unexpected error occurred during Google sign up.";
      toast.error(errorMsg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="text-center">
        <Link href="/" className="inline-block transform hover:scale-102 transition">
          <Logo iconClassName="h-10 w-10 mx-auto" />
        </Link>
        <p className="mt-3 text-xs text-neutral-400">
          Initialize candidate profile on CareerOS cluster.
        </p>
      </div>

      <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl shadow-2xl">
        <form onSubmit={handleSubmit}>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-bold text-white font-display">
              {mode === "signup" ? "Create Account" : "Verify Email"}
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400">
              {mode === "signup" 
                ? "Includes 2 free analyses per tool. Upgrade at any cycle."
                : `Enter the security verification code sent to ${emailAddress}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {mode === "signup" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="text-neutral-300 font-semibold">Full Candidate Name</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Jane Doe"
                    required
                    autoComplete="name"
                    className="bg-black/30 border-white/5 focus:border-[#5ed29c]/40 text-xs h-9.5 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-neutral-300 font-semibold">Email Registration</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="developer@careeros.com"
                    required
                    autoComplete="email"
                    className="bg-black/30 border-white/5 focus:border-[#5ed29c]/40 text-xs h-9.5 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-neutral-300 font-semibold">Security Key Phrase</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      className="bg-black/30 border-white/5 focus:border-[#5ed29c]/40 text-xs h-9.5 rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="code" className="text-neutral-300 font-semibold">Verification Code</Label>
                <Input
                  id="code"
                  name="code"
                  type="text"
                  placeholder="123456"
                  required
                  className="bg-black/30 border-white/5 focus:border-[#5ed29c]/40 text-xs h-9.5 rounded-xl animate-pulse-subtle"
                />
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-bold text-xs h-9.5 rounded-xl shadow-[0_0_15px_rgba(94,210,156,0.2)]"
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "signup" ? (
                <UserPlus className="h-4 w-4 mr-1.5" />
              ) : (
                <ArrowRight className="h-4 w-4 mr-1.5" />
              )}
              {mode === "signup" ? "Register Platform Account" : "Verify & Complete Enrollment"}
            </Button>

            {mode === "verify" && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setMode("signup")}
                className="w-full text-neutral-400 hover:text-white text-xs h-9.5"
              >
                Back to Registration
              </Button>
            )}

            {mode === "signup" && (
              <>
                {/* Separator lines */}
                <div className="relative flex py-2 items-center w-full">
                  <div className="flex-grow border-t border-white/[0.06]" />
                  <span className="flex-shrink mx-3 text-[9px] text-neutral-500 font-bold uppercase tracking-wider">or</span>
                  <div className="flex-grow border-t border-white/[0.06]" />
                </div>

                {/* Google Authentication Button */}
                <Button
                  type="button"
                  variant="outline"
                  disabled={!isLoaded || googleLoading || loading}
                  onClick={handleGoogleSignUp}
                  className="w-full border-white/10 bg-white/5 hover:bg-white/10 text-white text-xs h-9.5 rounded-xl flex items-center justify-center gap-2"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#5ed29c]" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        fill="#EA4335"
                      />
                    </svg>
                  )}
                  {googleLoading ? "Redirecting to Google…" : "Continue with Google"}
                </Button>

                <p className="text-center text-xs text-neutral-400 mt-2">
                  Already have credentials?{" "}
                  <Link href="/login" className="font-semibold text-[#5ed29c] hover:underline">
                    Authenticate session
                  </Link>
                </p>
              </>
            )}
          </CardFooter>
        </form>
      </Card>
      {/* Clerk Bot Protection CAPTCHA container */}
      <div id="clerk-captcha" />
    </div>
  );
}

export default function SignupPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <Card className="premium-glass luxury-border border-none bg-white/[0.01] rounded-2xl p-8 text-center space-y-3">
        <CardTitle className="text-base font-bold text-white font-display">
          Authentication Not Configured
        </CardTitle>
        <CardDescription className="text-xs text-neutral-400">
          Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in your environment to enable sign-up.
        </CardDescription>
        <Button asChild size="sm" variant="outline" className="border-white/10 text-xs">
          <Link href="/">Back to home</Link>
        </Button>
      </Card>
    );
  }

  return <SignupForm />;
}