# Hardening Step 2 — Lightweight rate limiting / abuse protection

**Scope:** Add simple, in-memory rate limiting to sensitive API routes. No UI changes, no payment gateway changes, no `AUTH_BYPASS` changes.

---

## Helper added

**File:** `src/lib/rate-limit.ts`

- **Algorithm:** Sliding window in memory. For each key we keep a list of request timestamps; on each check we drop timestamps older than the window, then allow the request only if the count is below the limit.
- **Key:** `routeName:identifier` where:
  - **identifier** = authenticated user id when available (checkout, pay, cart), else client IP.
  - **login:** no user → key = `login:<IP>`.
  - **POS:** key = `pos:<IP>` (no session before rate check; optional to key by operator later).
- **Exports:**
  - `getClientIp(request)` — from `x-forwarded-for` (first entry), `x-real-ip`, or `"unknown"`.
  - `getRateLimitKey(request, routeName, userId?)` — builds scoped key.
  - `checkRateLimit(key, limit, windowMs)` — returns `true` if rate limited, else records request and returns `false`.
  - `WINDOW_MS` = 60_000 (1 minute).
  - `LIMITS` — per-route max requests per window (see below).
- **Logging:** On limit exceeded, one server log line: `[rate-limit] Limit exceeded for key prefix: <routeName>` (no IP/user in log).

---

## Routes protected

| Route | Key basis | Limit | Window |
|-------|-----------|-------|--------|
| `POST /api/auth/login` | IP | 5 | 1 min |
| `POST /api/checkout` | user id (else IP) | 10 | 1 min |
| `POST /api/pay/parent` | user id (else IP) | 5 | 1 min |
| `POST /api/cart/add` | user id (else IP) | 30 (shared) | 1 min |
| `POST /api/cart/set` | user id (else IP) | 30 (shared) | 1 min |
| `POST /api/cart/update` | user id (else IP) | 30 (shared) | 1 min |
| `POST /api/pos/lookup-card` | IP | 10 | 1 min |
| `POST /api/pos/trusted-charge` | IP | 10 | 1 min |

---

## Exact limits chosen

- **login:** 5/min (strict — brute-force protection).
- **checkout:** 10/min (moderate).
- **pay:** 5/min (strict).
- **cart add/set/update:** 30/min per user across all three endpoints (same key prefix; relaxed but bounded).
- **POS lookup-card, trusted-charge:** 10/min each by IP (strict).

All use the same 1-minute sliding window. Cart routes share the same limit (30) and the same key prefix `cart`, so one user has 30 cart mutations per minute across add/set/update combined.

---

## Response behavior

- On limit exceeded: **429** with JSON `{ "error": "Too many requests. Try again later." }` via `jsonError()` where used; POS uses the same message and status.
- No change to successful response shapes or to auth/business logic.

---

## Known limitations of in-memory limiting on serverless

1. **Per-instance only:** The store is a process-local `Map`. On serverless (e.g. Vercel), each instance has its own store, so limits are per instance, not global. A client can exceed the limit by hitting multiple instances.
2. **Cold starts:** New instances start with an empty store; limits do not persist across cold starts or across instances.
3. **No persistence:** Restart or scale-down clears state. No distributed state (Redis, etc.) is used.
4. **Best effort:** This reduces abuse and brute force from a single client hitting one instance; it is not a strong guarantee under high concurrency or many instances.

---

## Next recommended upgrade path (distributed limiting)

For production-grade, global rate limiting later:

1. **Redis (or similar):** Use a Redis-backed sliding window or token bucket (e.g. `ioredis`, `@upstash/ratelimit`) keyed by the same `routeName:identifier`. Deploy Redis (Upstash, ElastiCache, etc.) and call it from API route handlers or middleware.
2. **Middleware vs per-route:** Next.js middleware can read headers and call Redis for a single place to enforce limits, but middleware has no access to Supabase user id; so either (a) keep per-route checks in handlers with Redis there, or (b) rate limit by IP in middleware and keep user-based limits in handlers.
3. **Config:** Move limits and window to env or config so they can be tuned without code changes.
4. **Retry-After:** Optionally add `Retry-After` header on 429 responses using the window length or next-available time.

No DB schema changes were made. No unrelated modules were refactored.
