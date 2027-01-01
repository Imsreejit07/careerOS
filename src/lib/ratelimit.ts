import "server-only";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  reason?: string;
}

type Tier = "free" | "pro" | "lifetime";

const LIMITS: Record<Tier, { perMinute: number; perHour: number }> = {
  free: { perMinute: 6, perHour: 40 },
  pro: { perMinute: 20, perHour: 200 },
  lifetime: { perMinute: 20, perHour: 200 },
};

const MAX_BUCKETS = 10_000;
const minuteBuckets = new Map<string, number[]>();
const hourBuckets = new Map<string, number[]>();

function pruneBucketMap(map: Map<string, number[]>, now: number, windowMs: number) {
  if (map.size <= MAX_BUCKETS) return;
  for (const [k, timestamps] of map.entries()) {
    const active = timestamps.filter((t) => now - t < windowMs);
    if (active.length === 0) {
      map.delete(k);
    } else {
      map.set(k, active);
    }
    if (map.size <= MAX_BUCKETS * 0.8) break;
  }
}

function checkMemoryWindow(
  map: Map<string, number[]>,
  key: string,
  limit: number,
  windowMs: number,
  now: number
): { allowed: boolean; remaining: number; resetInSec: number } {
  const prev = map.get(key) || [];
  const active = prev.filter((t) => now - t < windowMs);

  if (active.length >= limit) {
    const oldest = active[0];
    const resetInSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    map.set(key, active);
    return { allowed: false, remaining: 0, resetInSec };
  }

  active.push(now);
  map.set(key, active);
  pruneBucketMap(map, now, windowMs);

  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    resetInSec: Math.ceil(windowMs / 1000),
  };
}

/**
 * Optional zero-dependency Upstash Redis REST sliding window increment.
 * Automatically activates when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set.
 * Returns null if unconfigured or unavailable so caller falls back safely to in-memory limiting.
 */
async function checkUpstashWindow(
  redisKey: string,
  limit: number,
  windowSec: number
): Promise<{ allowed: boolean; remaining: number; resetInSec: number } | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 900);

    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSec, "NX"],
        ["TTL", redisKey],
      ]),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timer);
    if (!res.ok) return null;

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data?.[0]?.result ?? 0);
    const ttl = Number(data?.[2]?.result ?? windowSec);
    const resetInSec = ttl > 0 ? ttl : windowSec;

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      resetInSec,
    };
  } catch {
    return null;
  }
}

/**
 * Dual-window rate limiter (per-minute burst + per-hour fair-use cap).
 * Works completely free out-of-the-box using bounded in-memory sliding windows,
 * and upgrades automatically to distributed limiting if Upstash Redis env vars are configured.
 */
export async function checkRateLimit(
  userId: string,
  tier: Tier = "free",
  scope = "ai"
): Promise<RateLimitResult> {
  const cfg = LIMITS[tier] || LIMITS.free;
  const now = Date.now();
  const minBucket = Math.floor(now / 60_000);
  const hrBucket = Math.floor(now / 3_600_000);

  const upstashMinKey = `rl:${scope}:m:${userId}:${minBucket}`;
  const upstashHrKey = `rl:${scope}:h:${userId}:${hrBucket}`;

  // Try Upstash Redis in parallel if configured
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    const [minRes, hrRes] = await Promise.all([
      checkUpstashWindow(upstashMinKey, cfg.perMinute, 60),
      checkUpstashWindow(upstashHrKey, cfg.perHour, 3600),
    ]);

    if (minRes && hrRes) {
      if (!minRes.allowed) {
        return {
          allowed: false,
          remaining: 0,
          resetInSec: minRes.resetInSec,
          reason: `Too many requests. Please wait ${minRes.resetInSec}s and try again.`,
        };
      }
      if (!hrRes.allowed) {
        return {
          allowed: false,
          remaining: 0,
          resetInSec: hrRes.resetInSec,
          reason: `Hourly fair-use limit reached. Try again in ${Math.ceil(hrRes.resetInSec / 60)} min.`,
        };
      }
      return {
        allowed: true,
        remaining: Math.min(minRes.remaining, hrRes.remaining),
        resetInSec: minRes.resetInSec,
      };
    }
  }

  // Zero-setup in-memory sliding window fallback
  const memKey = `${scope}:${userId}`;
  const minCheck = checkMemoryWindow(minuteBuckets, memKey, cfg.perMinute, 60_000, now);
  if (!minCheck.allowed) {
    return {
      allowed: false,
      remaining: 0,
      resetInSec: minCheck.resetInSec,
      reason: `Too many requests. Please wait ${minCheck.resetInSec}s and try again.`,
    };
  }

  const hrCheck = checkMemoryWindow(hourBuckets, memKey, cfg.perHour, 3_600_000, now);
  if (!hrCheck.allowed) {
    return {
      allowed: false,
      remaining: 0,
      resetInSec: hrCheck.resetInSec,
      reason: `Hourly fair-use limit reached. Try again in ${Math.ceil(hrCheck.resetInSec / 60)} min.`,
    };
  }

  return {
    allowed: true,
    remaining: Math.min(minCheck.remaining, hrCheck.remaining),
    resetInSec: minCheck.resetInSec,
  };
}
