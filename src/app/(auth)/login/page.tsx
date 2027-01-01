"use client";

import { Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, LogIn, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/sonner";
import { Logo } from "@/components/brand/Logo";
import { useSignIn } from "@clerk/nextjs/legacy";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { isLoaded, signIn, setActive } = useSignIn();

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/sso-callback");
  }, [router]);

  const [mode, setMode] = useState<"signin" | "forgot_email" | "forgot_reset" | "verify_trust">("signin");
  const [emailForReset, setEmailForReset] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);

    const fd = new FormData(e.currentTarget);
    const email = fd.get("email") as string;

    try {
      if (mode === "signin") {
        const password = fd.get("password") as string;
        const result = await signIn.create({
          identifier: email,
          password,
        });

        if (result.status === "complete") {
          await setActive({ session: result.createdSessionId });
          toast.success("Welcome back to Proxima.");
          router.push("/dashboard");
        } else if (result.status === "needs_client_trust") {
          const emailFactor = result.supportedSecondFactors?.find(
            (f) => (f as { strategy: string }).strategy === "email_code"
          );
          if (emailFactor) {
            await signIn.prepareSecondFactor({ strategy: "email_code" });
            setEmailForReset(email);
            setMode("verify_trust");
            toast.info("Verification code sent to your email.");
          } else {
            toast.error("Unrecognized device. Please verify your identity.");
          }
        } else {
          toast.error("Sign-in could not be completed. Status: " + result.status);
        }
      } else if (mode === "verify_trust") {
        const code = fd.get("code") as string;
        const result = await signIn.attemptSecondFactor({
          strategy: "email_code",
          code,
        });

        if (result.status === "complete") {
          await setActive({ session: result.createdSessionId });
          toast.success("Device verified. Welcome back to Proxima.");
          router.push("/dashboard");
        } else {
          toast.error("Verification could not be completed. Status: " + result.status);
        }
      } else if (mode === "forgot_email") {
        await signIn.create({
          strategy: "reset_password_email_code",
          identifier: email,
        });
        setEmailForReset(email);
        setMode("forgot_reset");
        toast.success("Password reset code sent to your inbox.");
      } else if (mode === "forgot_reset") {
        const code = fd.get("code") as string;
        const password = fd.get("password") as string;
        const result = await signIn.attemptFirstFactor({
          strategy: "reset_password_email_code",
          code,
          password,
        });

        if (result.status === "complete") {
          await setActive({ session: result.createdSessionId });
          toast.success("Password updated. Signing you in.");
          router.push("/dashboard");
        } else {
          toast.error("Password reset could not be completed.");
        }
      }
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message: string }[]; message?: string };
      toast.error(clerkError.errors?.[0]?.message || clerkError.message || "Authentication error.");
    } finally {
      setLoading(false);
    }
  }

  const handleGoogleSignIn = async () => {
    if (!isLoaded || googleLoading) return;
    setGoogleLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy: "oauth_google",
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/dashboard",
      });
    } catch (err: unknown) {
      setGoogleLoading(false);
      const errorMsg = err instanceof Error ? err.message : "Could not start Google sign-in.";
      toast.error(errorMsg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Link href="/" className="inline-flex justify-center">
          <Logo iconClassName="h-9 w-9" />
        </Link>
        <p className="mt-2.5 text-sm text-neutral-400">
          Sign in to your workspace
        </p>
      </div>

      <Card className="border border-white/[0.08] bg-[#0c1311] rounded-2xl shadow-2xl">
        <form onSubmit={handleSubmit}>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-white font-display">
              {mode === "signin" && "Welcome back"}
              {mode === "forgot_email" && "Reset password"}
              {mode === "forgot_reset" && "Set a new password"}
              {mode === "verify_trust" && "Verify this device"}
            </CardTitle>
            <CardDescription className="text-xs text-neutral-400">
              {mode === "signin" &&
                (searchParams.get("confirmed") === "0"
                  ? "Check your inbox for a verification link before signing in."
                  : "Enter your email and password to continue.")}
              {mode === "forgot_email" && "Enter your email to receive a 6-digit reset code."}
              {mode === "forgot_reset" && `Enter the code sent to ${emailForReset}.`}
              {mode === "verify_trust" && `Enter the code sent to ${emailForReset} to trust this device.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-neutral-300 font-medium">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@proxima.app"
                defaultValue={emailForReset}
                required
                autoComplete="email"
                disabled={mode === "forgot_reset" || mode === "verify_trust"}
                className="bg-black/30 border-white/[0.1] focus:border-[#5ed29c]/50 text-sm h-10 rounded-lg"
              />
            </div>

            {mode === "verify_trust" && (
              <div className="space-y-2">
                <Label htmlFor="code" className="text-neutral-300 font-medium">Verification code</Label>
                <Input
                  id="code"
                  name="code"
                  type="text"
                  placeholder="123456"
                  required
                  className="bg-black/30 border-white/[0.1] focus:border-[#5ed29c]/50 text-sm h-10 rounded-lg font-mono tracking-widest"
                />
              </div>
            )}

            {mode === "signin" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-neutral-300 font-medium">Password</Label>
                  <button
                    type="button"
                    onClick={() => setMode("forgot_email")}
                    className="text-xs text-neutral-400 hover:text-[#5ed29c] transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="bg-black/30 border-white/[0.1] focus:border-[#5ed29c]/50 text-sm h-10 rounded-lg pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === "forgot_reset" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="code" className="text-neutral-300 font-medium">Reset code</Label>
                  <Input
                    id="code"
                    name="code"
                    type="text"
                    placeholder="123456"
                    required
                    className="bg-black/30 border-white/[0.1] focus:border-[#5ed29c]/50 text-sm h-10 rounded-lg font-mono tracking-widest"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-neutral-300 font-medium">New password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Create a new password"
                      required
                      className="bg-black/30 border-white/[0.1] focus:border-[#5ed29c]/50 text-sm h-10 rounded-lg pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pt-2">
            <Button
              type="submit"
              className="w-full bg-[#5ed29c] hover:bg-[#4cb886] text-[#070b0a] font-semibold text-sm h-10 rounded-lg"
              disabled={loading}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <LogIn className="h-4 w-4 mr-1.5" />}
              {mode === "signin" && "Sign in"}
              {mode === "forgot_email" && "Send reset code"}
              {mode === "forgot_reset" && "Update password"}
              {mode === "verify_trust" && "Verify device"}
            </Button>

            {mode !== "signin" && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setMode("signin")}
                className="w-full text-neutral-400 hover:text-white text-xs h-9"
              >
                Back to sign in
              </Button>
            )}

            {mode === "signin" && (
              <>
                <div className="relative flex py-2 items-center w-full">
                  <div className="flex-grow border-t border-white/[0.08]" />
                  <span className="flex-shrink mx-3 text-xs text-neutral-500">or</span>
                  <div className="flex-grow border-t border-white/[0.08]" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  disabled={!isLoaded || googleLoading || loading}
                  onClick={handleGoogleSignIn}
                  className="w-full border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.07] text-white text-sm h-10 rounded-lg flex items-center justify-center gap-2"
                >
                  {googleLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#5ed29c]" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                    </svg>
                  )}
                  {googleLoading ? "Redirecting to Google…" : "Continue with Google"}
                </Button>

                <p className="text-center text-xs text-neutral-400 mt-2">
                  Don&apos;t have an account?{" "}
                  <Link href="/signup" className="font-medium text-[#5ed29c] hover:underline">
                    Create one
                  </Link>
                </p>
              </>
            )}
          </CardFooter>
        </form>
      </Card>
      <div id="clerk-captcha" />
    </div>
  );
}

export default function LoginPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <Card className="border border-white/[0.08] bg-[#0c1311] rounded-2xl p-8 text-center space-y-3">
        <CardTitle className="text-base font-semibold text-white font-display">
          Authentication Not Configured
        </CardTitle>
        <CardDescription className="text-xs text-neutral-400">
          Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in your environment to enable sign-in.
        </CardDescription>
        <Button asChild size="sm" variant="outline" className="border-white/10 text-xs">
          <Link href="/">Back to home</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Suspense
      fallback={
        <Card className="border border-white/[0.08] bg-[#0c1311] rounded-2xl p-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#5ed29c]" />
        </Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}