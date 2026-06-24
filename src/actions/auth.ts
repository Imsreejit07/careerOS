"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { z } from "zod";

// ============================================================================
// Auth server actions. Each validates inputs, delegates to Supabase Auth,
// and emits analytics. Redirect via revalidatePath for caller convenience.
// ============================================================================

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const signupSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  fullName: z.string().min(1, "Name is required.").max(100),
});

type AuthResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

export async function signIn(
  formData: FormData
): Promise<AuthResult> {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { success: false, error: authErrorMessage(error.message) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await track({ event: AnalyticsEvents.SIGNUP, userId: user.id });
  }

  revalidatePath("/", "layout");
  return { success: true, redirectTo: "/dashboard" };
}

export async function signUp(
  formData: FormData
): Promise<AuthResult> {
  const raw = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
    fullName: formData.get("fullName") as string,
  };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
    },
  });

  if (error) {
    return { success: false, error: authErrorMessage(error.message) };
  }

  // Check if email confirmation is required
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await track({ event: AnalyticsEvents.SIGNUP, userId: user.id, properties: { method: "email" } });
  }

  revalidatePath("/", "layout");

  // If no session, user needs to confirm email
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    return { success: true, redirectTo: "/login?confirmed=0" };
  }

  return { success: true, redirectTo: "/dashboard" };
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}

/**
 * Get the current authenticated user (server-side). Returns null if not logged in.
 */
export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/**
 * Get the current user's profile. Returns null if not logged in.
 */
export async function getCurrentProfile() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return profile;
}

/** Map Supabase auth error codes to user-friendly messages. */
function authErrorMessage(code: string): string {
  const map: Record<string, string> = {
    "invalid_credentials": "Invalid email or password.",
    "invalid login credentials": "Invalid email or password.",
    "email not confirmed": "Please confirm your email first.",
    "user already exists": "An account with this email already exists.",
    "weak password": "Password must be at least 6 characters.",
    "too many requests": "Too many attempts. Try again in a moment.",
  };
  return map[code.toLowerCase()] || "Something went wrong. Please try again.";
}
