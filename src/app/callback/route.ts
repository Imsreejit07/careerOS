import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// ============================================================================
// OAuth callback. Exchanges the code for a session, sets cookies, redirects
// to dashboard (or the originally requested page).
// ============================================================================

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/dashboard";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, requestUrl.origin));
    }
  }

  // On failure, redirect to login with error
  return NextResponse.redirect(
    new URL("/login?error=oauth_failed", requestUrl.origin)
  );
}
