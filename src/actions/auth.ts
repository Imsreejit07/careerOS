"use server";

import { cache } from "react";
import { revalidatePath } from "next/cache";
import { auth, createClerkClient, currentUser } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getWelcomeEmailHtml } from "@/components/email/templates";
import { sendEmailAsync } from "@/lib/email";
import type { Profile } from "@/types";

// Bounded in-memory TTL cache for hot profile lookups so rapid menu navigation
// never stalls on repeated Clerk API + Supabase round-trips.
const PROFILE_TTL_MS = 60_000;
const PROFILE_CACHE_MAX = 5_000;

interface CachedProfileEntry {
  profile: Profile;
  expiresAt: number;
}

const profileCache = new Map<string, CachedProfileEntry>();

function getCachedProfileEntry(key: string): Profile | null {
  const entry = profileCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    profileCache.delete(key);
    return null;
  }
  return entry.profile;
}

function setCachedProfileEntry(key: string, profile: Profile): void {
  if (profileCache.size >= PROFILE_CACHE_MAX) {
    // Evict oldest insertion (Map preserves insertion order)
    const oldestKey = profileCache.keys().next().value;
    if (oldestKey) profileCache.delete(oldestKey);
  }
  profileCache.set(key, { profile, expiresAt: Date.now() + PROFILE_TTL_MS });
}

export async function invalidateProfileCache(clerkUserId?: string): Promise<void> {
  if (clerkUserId) {
    profileCache.delete(getUuidFromClerkId(clerkUserId));
    return;
  }
  profileCache.clear();
}

export async function invalidateProfileCacheByUuid(userUuid: string): Promise<void> {
  profileCache.delete(userUuid);
}

function getClerkClient() {
  if (!process.env.CLERK_SECRET_KEY) return null;
  return createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
}

/**
 * Fast local JWT auth check (<1ms, zero network call to Clerk REST API).
 * Returns the derived UUID and Clerk userId, or null if not signed in.
 */
export const getSessionUserId = cache(async (): Promise<{ clerkId: string; id: string } | null> => {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return null;
  }
  try {
    const { userId } = await auth();
    if (!userId) return null;
    return { clerkId: userId, id: getUuidFromClerkId(userId) };
  } catch (e) {
    console.error("Error verifying auth session:", e);
    return null;
  }
});

/**
 * Get the current authenticated user (server-side). Returns null if not logged in.
 * Uses local JWT auth() + cached profile before falling back to Clerk's REST API.
 */
export async function getCurrentUser() {
  const session = await getSessionUserId();
  if (!session) return null;

  const cached = getCachedProfileEntry(session.id);
  if (cached) {
    return { id: cached.id, email: cached.email };
  }

  try {
    const supabase = createSupabaseAdminClient();
    const { data } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("id", session.id)
      .maybeSingle();
    if (data) {
      return { id: data.id, email: data.email };
    }
  } catch {
    // Fallback to Clerk API below
  }

  try {
    const user = await currentUser();
    if (!user) return null;
    return {
      id: session.id,
      email: user.emailAddresses[0]?.emailAddress || "",
    };
  } catch (e) {
    console.error("Error fetching current user from Clerk:", e);
    return null;
  }
}

/**
 * Helper to dispatch welcome email in the background without blocking authentication/navigation.
 */
function triggerWelcomeEmailInBackground(userId: string, email: string, fullName: string) {
  void (async () => {
    try {
      const clerk = getClerkClient();
      if (!clerk) return;
      const clerkUser = await clerk.users.getUser(userId);
      if (!clerkUser.privateMetadata?.welcomeEmailSent) {
        const html = getWelcomeEmailHtml(fullName);
        sendEmailAsync({
          to: email,
          subject: "Welcome to CareerOS!",
          html,
        });

        await clerk.users.updateUserMetadata(userId, {
          privateMetadata: {
            welcomeEmailSent: true,
          },
        });
      }
    } catch (welcomeError) {
      console.warn("[Welcome Flow] Background welcome email notice:", welcomeError);
    }
  })();
}

/**
 * Ultra-fast request-cached + TTL-cached profile fetch.
 * - Uses auth() local JWT verification instead of hitting Clerk's API on every page load.
 * - Only calls Clerk currentUser() on the very first login when no profile exists in DB yet.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const session = await getSessionUserId();
  if (!session) return null;

  const derivedUuid = session.id;

  // 1. Hot in-memory TTL cache hit (~0ms)
  const cached = getCachedProfileEntry(derivedUuid);
  if (cached) return cached;

  try {
    const supabase = createSupabaseAdminClient();

    // 2. Fast indexed primary-key lookup in Supabase
    const { data: profile, error: selectError } = await supabase
      .from("profiles")
      .select("id, email, full_name, plan, stripe_customer_id, stripe_subscription_id, lifetime_purchase_at, current_period_end, created_at, updated_at")
      .eq("id", derivedUuid)
      .maybeSingle();

    if (profile) {
      const typedProfile = profile as Profile;
      setCachedProfileEntry(derivedUuid, typedProfile);
      return typedProfile;
    }

    // Handle unreachable Supabase immediately without calling Clerk API unnecessarily
    if (
      selectError &&
      (selectError.message?.includes("fetch failed") ||
        (selectError as unknown as { cause?: { code?: string } }).cause?.code === "ENOTFOUND")
    ) {
      const now = new Date().toISOString();
      return {
        id: derivedUuid,
        email: "",
        full_name: "User",
        plan: "free",
        stripe_customer_id: null,
        stripe_subscription_id: null,
        lifetime_purchase_at: null,
        current_period_end: null,
        created_at: now,
        updated_at: now,
      };
    }

    // 3. First-time signup only: fetch email/name from Clerk API once and persist
    const user = await currentUser();
    if (!user) return null;

    const email = user.emailAddresses[0]?.emailAddress || "";
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "User";

    try {
      const { data: existingUser } = await supabase.auth.admin.getUserById(derivedUuid);
      if (!existingUser?.user) {
        await supabase.auth.admin.createUser({
          id: derivedUuid,
          email,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });
      }
    } catch (e) {
      console.warn("Auth user creation note:", e);
    }

    const { data: newProfile } = await supabase
      .from("profiles")
      .upsert(
        {
          id: derivedUuid,
          email,
          full_name: fullName,
          plan: "free",
        },
        { onConflict: "id" }
      )
      .select("id, email, full_name, plan, stripe_customer_id, stripe_subscription_id, lifetime_purchase_at, current_period_end, created_at, updated_at")
      .single();

    if (email) {
      triggerWelcomeEmailInBackground(user.id, email, fullName);
    }

    if (newProfile) {
      const typedProfile = newProfile as Profile;
      setCachedProfileEntry(derivedUuid, typedProfile);
      return typedProfile;
    }

    const fallback: Profile = {
      id: derivedUuid,
      email,
      full_name: fullName,
      plan: "free",
      stripe_customer_id: null,
      stripe_subscription_id: null,
      lifetime_purchase_at: null,
      current_period_end: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return fallback;
  } catch (dbError) {
    console.warn("Supabase database error in getCurrentProfile:", dbError);
    const now = new Date().toISOString();
    return {
      id: derivedUuid,
      email: "",
      full_name: "User",
      plan: "free",
      stripe_customer_id: null,
      stripe_subscription_id: null,
      lifetime_purchase_at: null,
      current_period_end: null,
      created_at: now,
      updated_at: now,
    };
  }
});

export async function signOut() {
  const session = await getSessionUserId();
  if (session) {
    profileCache.delete(session.id);
  }
  revalidatePath("/", "layout");
}
