"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { track, AnalyticsEvents } from "@/lib/analytics";
import { z } from "zod";
import type { Application, ApplicationStatus } from "@/types";

// ============================================================================
// Job Application Tracker — CRUD actions.
// ============================================================================

const createSchema = z.object({
  company: z.string().min(1, "Company is required.").max(200),
  role: z.string().min(1, "Role is required.").max(200),
  status: z.enum(["saved", "applied", "oa", "interview", "offer", "rejected"]).optional(),
  url: z.string().max(500).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  applied_at: z.string().nullable().optional(),
});

export async function createApplication(formData: FormData): Promise<
  | { success: true; id: string }
  | { success: false; error: string }
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const raw = {
    company: (formData.get("company") as string) || "",
    role: (formData.get("role") as string) || "",
    status: (formData.get("status") as ApplicationStatus) || "saved",
    url: (formData.get("url") as string) || null,
    notes: (formData.get("notes") as string) || null,
    applied_at: (formData.get("applied_at") as string) || null,
  };

  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

  const { data, error } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      ...parsed.data,
    })
    .select("id")
    .single();

  if (error || !data) return { success: false, error: "Failed to create application." };

  await track({
    event: AnalyticsEvents.APPLICATION_ADDED,
    userId: user.id,
    properties: { company: parsed.data.company },
  });

  revalidatePath("/tracker");
  return { success: true, id: data.id };
}

export async function updateApplicationStatus(
  id: string,
  status: ApplicationStatus
): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("applications")
    .update({ status })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return false;

  await track({
    event: AnalyticsEvents.APPLICATION_STATUS_CHANGED,
    userId: user.id,
    properties: { id, status },
  });

  revalidatePath("/tracker");
  return true;
}

export async function updateApplicationNotes(
  id: string,
  notes: string
): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("applications")
    .update({ notes })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return false;

  revalidatePath("/tracker");
  return true;
}

export async function deleteApplication(id: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return false;
  revalidatePath("/tracker");
  return true;
}

export async function listApplications(): Promise<Application[]> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("applications")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (data as Application[]) || [];
}
