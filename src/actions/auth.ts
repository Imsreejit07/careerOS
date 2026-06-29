"use server";

import { revalidatePath } from "next/cache";
import { createClerkClient, currentUser } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getWelcomeEmailHtml } from "@/components/email/templates";
import { sendEmailAsync } from "@/lib/email";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

/**
 * Get the current authenticated user (server-side). Returns null if not logged in.
 */
export async function getCurrentUser() {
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
 * Get the current user's profile. Returns null if not logged in.
 * If the profile does not exist in the database, it syncs/creates it.
 */
export async function getCurrentProfile() {
  const user = await currentUser();
  if (!user) return null;

  const derivedUuid = getUuidFromClerkId(user.id);
  const email = user.emailAddresses[0]?.emailAddress || "";
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || "User";

  const supabase = createSupabaseAdminClient();

  // Try to find the profile
  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", derivedUuid)
    .single();

  if (!profile) {
    // Check/create the corresponding auth.users record in Supabase to fulfill foreign key constraint
    try {
      // 1. Find conflicting legacy registrations for this email
      let conflictingId: string | null = null;

      // Method A: Check profiles table first (direct database query, no pagination issues)
      const { data: conflictingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (conflictingProfile && conflictingProfile.id !== derivedUuid) {
        conflictingId = conflictingProfile.id;
      }

      // Method B: Fallback/Double check users list if no profile found but conflict might exist in auth.users
      if (!conflictingId) {
        const { data: usersData, error: listError } = await supabase.auth.admin.listUsers();
        if (!listError && usersData?.users) {
          const matchingUser = usersData.users.find(u => u.email?.toLowerCase() === email.toLowerCase());
          if (matchingUser && matchingUser.id !== derivedUuid) {
            conflictingId = matchingUser.id;
          }
        }
      }

      // If a conflict was identified, delete referencing database rows to avoid foreign key failures
      if (conflictingId) {
        console.log(`Resolving conflict: Deleting legacy user ${conflictingId} data for email ${email}`);
        await Promise.all([
          supabase.from("analyses").delete().eq("user_id", conflictingId),
          supabase.from("resumes").delete().eq("user_id", conflictingId),
          supabase.from("applications").delete().eq("user_id", conflictingId),
          supabase.from("usage_events").delete().eq("user_id", conflictingId),
          supabase.from("analytics_events").delete().eq("user_id", conflictingId),
        ]);
        await supabase.from("profiles").delete().eq("id", conflictingId);
        const { error: deleteError } = await supabase.auth.admin.deleteUser(conflictingId);
        if (deleteError) {
          console.warn("Could not delete legacy auth user from Supabase:", deleteError);
        }
      }

      // 2. Ensure auth user exists with correct deterministic UUID
      const { data: existingUser, error: getError } = await supabase.auth.admin.getUserById(derivedUuid);
      if (getError || !existingUser?.user) {
        const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
          id: derivedUuid,
          email,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });
        if (createError) {
          console.error("Supabase Admin createUser failed:", createError);
        } else {
          console.log("Supabase Admin createUser succeeded:", newUser?.user?.id);
        }
      }
    } catch (e) {
      console.warn("Could not create/get auth user inside Supabase:", e);
    }

    // Try to get profile again (in case creation of auth user triggered profile creation automatically)
    const { data: profileRetry } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", derivedUuid)
      .single();

    if (profileRetry) {
      profile = profileRetry;
    } else {
      // Manually insert the profile if not created automatically
      const { data: newProfile, error: insertError } = await supabase
        .from("profiles")
        .insert({
          id: derivedUuid,
          email,
          full_name: fullName,
          plan: "free",
        })
        .select()
        .single();

      if (newProfile) {
        profile = newProfile;
      } else if (insertError?.code === "23505") {
        // The profile was created by the Supabase database trigger during/immediately after auth user creation
        const { data: finalProfile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", derivedUuid)
          .single();
        profile = finalProfile;
      } else {
        console.error("Failed to insert profile record manually:", insertError);
      }
    }

    // 3. Trigger Welcome Email exactly once using Clerk privateMetadata
    try {
      const clerkUser = await clerk.users.getUser(user.id);
      const welcomeSent = clerkUser.privateMetadata?.welcomeEmailSent;

      if (!welcomeSent) {
        console.log(`[Welcome Flow] Dispatching welcome email to ${email}`);
        const html = getWelcomeEmailHtml(fullName);
        sendEmailAsync({
          to: email,
          subject: "Welcome to CareerOS!",
          html,
        });

        // Set flag in Clerk user privateMetadata to ensure exactly-once delivery
        await clerk.users.updateUserMetadata(user.id, {
          privateMetadata: {
            welcomeEmailSent: true,
          },
        });
      }
    } catch (welcomeError) {
      console.error("[Welcome Flow] Failed to trigger or sync welcome email:", welcomeError);
    }
  }

  return profile;
}

export async function signOut() {
  // Client-side sign out is handled by Clerk's useClerk or useSignOut.
  // This server action exists for backwards compatibility.
  revalidatePath("/", "layout");
}
