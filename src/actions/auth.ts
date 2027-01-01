"use server";

import { cache } from "react";
import { revalidatePath } from "next/cache";
import { createClerkClient, currentUser } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getWelcomeEmailHtml } from "@/components/email/templates";
import { sendEmailAsync } from "@/lib/email";

function getClerkClient() {
  if (!process.env.CLERK_SECRET_KEY) return null;
  return createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
}

/**
 * Get the current authenticated user (server-side). Returns null if not logged in.
 */
export async function getCurrentUser() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return null;
  }
  try {
    const user = await currentUser();
    if (!user) return null;
    return {
      id: getUuidFromClerkId(user.id),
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
        console.log(`[Welcome Flow] Background dispatching welcome email to ${email}`);
        const html = getWelcomeEmailHtml(fullName);
        await sendEmailAsync({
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
 * Request-cached profile fetch. Returns null if not logged in.
 * If the profile does not exist in the database, it syncs/creates it fast.
 */
export const getCurrentProfile = cache(async () => {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) {
    return null;
  }
  const user = await currentUser();
  if (!user) return null;

  const derivedUuid = getUuidFromClerkId(user.id);
  const email = user.emailAddresses[0]?.emailAddress || "";
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "User";

  try {
    const supabase = createSupabaseAdminClient();

    // 1. Fast lookup
    const { data: profile, error: selectError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", derivedUuid)
      .single();

    if (profile) return profile;

    // Handle unreachable Supabase
    if (selectError && (selectError.message?.includes("fetch failed") || (selectError as unknown as { cause?: { code?: string } }).cause?.code === "ENOTFOUND")) {
      console.warn("Supabase endpoint is unreachable. Using fallback profile.");
      return {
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
    }

    // 2. Fast-path profile creation for new signup
    try {
      // Ensure auth.users record exists if required by schema constraint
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

    // Insert profile row
    const { data: newProfile } = await supabase
      .from("profiles")
      .insert({
        id: derivedUuid,
        email,
        full_name: fullName,
        plan: "free",
      })
      .select()
      .single();

    // Trigger welcome email asynchronously without awaiting
    triggerWelcomeEmailInBackground(user.id, email, fullName);

    if (newProfile) return newProfile;

    // Fallback double check on profile retry
    const { data: profileRetry } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", derivedUuid)
      .single();

    if (profileRetry) return profileRetry;
  } catch (dbError) {
    console.warn("Supabase database error in getCurrentProfile:", dbError);
  }

  // Fallback profile object if Supabase is offline/unreachable
  return {
    id: derivedUuid,
    email,
    full_name: fullName,
    plan: "free",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
});

export async function signOut() {
  revalidatePath("/", "layout");
}

