/**
 * Lightweight in-memory rate limiting (sliding window).
 * Key = route-scoped identifier (userId when available, else client IP).
 * Not shared across serverless instances; see docs/HARDENING-STEP-2.md for limitations.
 */

const store = new Map<string, number[]>();

/**
 * Get client IP from request (x-forwarded-for, x-real-ip, or "unknown").
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

/**
 * Build rate-limit key: prefer userId when provided and non-empty, else client IP.
 * Prefix with routeName so each route has its own window per identifier.
 */
export function getRateLimitKey(
  request: Request,
  routeName: string,
  userId?: string | null
): string {
  const id = userId?.trim();
  const identifier = id && id.length > 0 ? id : getClientIp(request);
  return `${routeName}:${identifier}`;
}

/**
 * Sliding-window check: if the number of requests in the last windowMs exceeds limit, returns true (rate limited).
 * Otherwise records this request and returns false.
 * Logs one line when limit is exceeded (no sensitive data).
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  let list = store.get(key) ?? [];
  list = list.filter((t) => t >= cutoff);
  if (list.length >= limit) {
    console.warn("[rate-limit] Limit exceeded for key prefix:", key.split(":")[0]);
    return true;
  }
  list.push(now);
  store.set(key, list);
  return false;
}

/** 1 minute in ms */
export const WINDOW_MS = 60_000;

/** Limits per route (requests per window) */
export const LIMITS = {
  /** login: strict */
  login: 5,
  /** checkout: moderate */
  checkout: 10,
  /** pay: strict */
  pay: 5,
  /** cart mutations: relaxed */
  cart: 30,
  /** POS: strict */
  pos: 10,
} as const;
