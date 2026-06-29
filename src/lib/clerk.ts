import crypto from "crypto";

/**
 * Deterministically maps any string-based Clerk user ID (e.g., 'user_...')
 * to a valid UUID format (v5/v4-like) to satisfy Supabase's UUID constraints.
 */
export function getUuidFromClerkId(clerkId: string): string {
  const hash = crypto.createHash("md5").update(clerkId).digest("hex");
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    hash.substring(12, 16),
    hash.substring(16, 20),
    hash.substring(20, 32),
  ].join("-");
}
