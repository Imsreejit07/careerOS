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
  "/login(.*)",
  "/signup(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const session = await auth();

  // If user is authenticated and tries to visit login/signup, redirect to dashboard
  if (session.userId && isPublicAuthRoute(req)) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Protect authenticated routes
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.[^?]+$).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
