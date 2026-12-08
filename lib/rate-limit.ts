type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const MAX_STORE_SIZE = 5000;

const globalForRateLimit = globalThis as unknown as {
  __portfolioRateLimitStore?: Map<string, RateLimitEntry>;
};

const store =
  globalForRateLimit.__portfolioRateLimitStore ??
  new Map<string, RateLimitEntry>();

if (!globalForRateLimit.__portfolioRateLimitStore) {
  globalForRateLimit.__portfolioRateLimitStore = store;
}

function pruneExpired(now: number) {
  if (store.size <= MAX_STORE_SIZE) return;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
  // If still above cap under flood, evict oldest entries.
  while (store.size > MAX_STORE_SIZE) {
    const firstKey = store.keys().next().value;
    if (firstKey === undefined) break;
    store.delete(firstKey);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 100);
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 100);
  return "unknown";
}
