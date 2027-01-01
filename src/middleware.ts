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

const isAuthRoute = createRouteMatcher([
  "/login(.*)",
  "/signup(.*)",
]);

const hasClerkConfig =
  Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) &&
  Boolean(process.env.CLERK_SECRET_KEY);

const clerkHandler = clerkMiddleware(async (auth, req) => {
  // Let Clerk OAuth handshake complete immediately without interference
  if (req.nextUrl.searchParams.has("__clerk_handshake")) {
    return NextResponse.next();
  }

  const protectedMatch = isProtectedRoute(req);
  const authRouteMatch = isAuthRoute(req);

  // Fast path: skip auth verification completely on public pages & webhooks
  if (!protectedMatch && !authRouteMatch) {
    return NextResponse.next();
  }

  const { userId } = await auth();

  // Signed-in user visiting login/signup goes straight to dashboard
  if (userId && authRouteMatch) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Unauthenticated user visiting protected route goes to login
  if (protectedMatch && !userId) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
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
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|pdf|mp4)).*)",
    "/(api|trpc)(.*)",
  ],
};
