import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/resume(.*)",
  "/cover-letter(.*)",
  "/interview(.*)",
  "/job-match(.*)",
  "/linkedin(.*)",
  "/career-roadmap(.*)",
  "/tracker(.*)",
  "/settings(.*)",
  "/upgrade(.*)",
]);

const isPublicAuthRoute = createRouteMatcher([
  "/",
  "/login(.*)",
  "/signup(.*)",
  "/sso-callback(.*)",
]);

const hasClerkConfig =
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
  Boolean(process.env.CLERK_SECRET_KEY);

const clerkHandler = clerkMiddleware(async (auth, req) => {
  // ────────────────────────────────────────────────────────────
  // CRITICAL: If this is a Clerk handshake (e.g. OAuth returning),
  // let Clerk handle it completely — do NOT interfere.
  // ────────────────────────────────────────────────────────────
  if (req.nextUrl.searchParams.has("__clerk_handshake")) {
    return NextResponse.next();
  }

  const { userId } = await auth();

  // If user is already signed in and visits login/signup, redirect to dashboard
  if (userId && isPublicAuthRoute(req)) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Protect authenticated routes
  if (isProtectedRoute(req) && !userId) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
});

export default function middleware(
  req: Parameters<typeof clerkHandler>[0],
  event: Parameters<typeof clerkHandler>[1]
) {
  if (!hasClerkConfig) {
    return NextResponse.next();
  }
  return clerkHandler(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.[^?]+$).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};