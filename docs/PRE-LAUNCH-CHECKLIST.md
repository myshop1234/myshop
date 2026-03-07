# Pre-Launch Readiness Checklist — MyShop / myshop-pos

Use this checklist when moving from private beta to real launch. **Must-do** items are required before accepting real payments or going fully public; **nice-to-have** can follow shortly after launch.

**Stack:** Next.js + Supabase  
**Last updated:** 2025-03

---

## 1) Security / auth

### Must-do before launch

- [ ] **Turn off AUTH_BYPASS**
  - Set `AUTH_BYPASS = false` in `src/middleware.ts` so PIN/session is enforced for POS and protected routes.
  - Set `AUTH_BYPASS = false` in:
    - `src/app/api/pos/trusted-charge/route.ts`
    - `src/app/api/pos/lookup-card/route.ts`
  - Verify: unauthenticated requests to protected API routes return 401; unauthenticated page visits redirect to `/login` (or `/auth` for shop) as intended.

- [ ] **Session and PIN**
  - Confirm `POS_COOKIE_SECRET` is a long random value (≥32 chars) and is not committed.
  - In production, set `POS_INSECURE_COOKIES=false` (or omit so cookies use Secure).
  - Test: login with correct PIN, then access POS; logout and confirm protected routes are inaccessible.

- [ ] **Env and secrets**
  - No `.env` or `.env.local` in version control; use Vercel/Supabase env for production.
  - Production uses `SUPABASE_SERVICE_ROLE_KEY` only on the server; never expose it to the client.
  - Confirm `GET /api/config/supabase` returns only anon key (or intended public config); no service role or other secrets.

- [ ] **Route protection**
  - Admin routes: require Supabase user + `profiles.role === 'admin'`; return 403 when not admin.
  - Merchant routes: require user + merchant role or store ownership as applicable; no cross-tenant access.
  - Customer/shop routes: require Supabase auth where needed (cart, checkout, orders); 401 when not signed in.

### Nice-to-have after launch

- [ ] Rate limit `POST /api/auth/login` (e.g. by IP or key) to reduce PIN brute-force risk.
- [ ] Optional: session timeout or re-auth for sensitive admin/merchant actions.
- [ ] Document which routes are public vs auth-required for future onboarding.

---

## 2) Payments

### Must-do before launch

- [ ] **Remove or gate payment simulation in production**
  - `POST /api/pay/parent` currently calls RPC `pay_parent_order_simulation` (DB-only status update; no money movement).
  - Either:
    - Replace with real gateway: call gateway, then mark parent/children paid only after gateway confirmation (webhook or sync response); or
    - Gate simulation: e.g. allow `pay_parent_order_simulation` only when `NODE_ENV !== 'production'` or an explicit `ALLOW_PAY_SIMULATION` is set, and ensure production never sets it.

- [ ] **Real payment integration (if going live with real money)**
  - Integrate chosen gateway (Stripe, ZainCash, etc.) for shop checkout.
  - Use gateway’s test mode for staging; switch to live keys only in production env.
  - Document which env vars are required (e.g. gateway secret key, webhook secret).

- [ ] **Webhook / confirmation / failure**
  - If gateway uses webhooks: implement verified webhook handler; update order/payment status from webhook; handle idempotency (see below).
  - If payment is synchronous: map gateway success/failure to order status and user-facing message; do not mark paid on client-only assumption.

- [ ] **Idempotency**
  - Payment and “mark paid” flow must be idempotent where possible (e.g. same webhook event or same idempotency key not applied twice).
  - DB: `pay_parent_order_simulation` is already idempotent for “parent already paid” (migration 045). Preserve equivalent behavior for real payment path.

### Nice-to-have after launch

- [ ] Retry policy for failed webhook processing or transient gateway errors.
- [ ] Admin view or log of payment attempts and outcomes for support.
- [ ] Clear user messaging when payment fails (e.g. “Payment declined”, “Try again” vs “Contact support”).

---

## 3) Orders / fulfillment

### Must-do before launch

- [ ] **Parent / sub-order verification**
  - Checkout creates one parent order and one child order per store; totals and line items match cart.
  - Spot-check: run a multi-store cart through checkout and confirm parent + children and amounts in DB.

- [ ] **Stock behavior**
  - Checkout uses `create_parent_order_from_cart()` with stock validation (migration 046): limited products must have `stock >= cart quantity`; row locking reduces race oversell.
  - Confirm: oversell attempt returns “Insufficient stock” (or equivalent) and no order is created; cart/stock state remains consistent.

- [ ] **Refunds / disputes**
  - Admin refunds: `POST /api/admin/refunds` and RPC (e.g. `admin_refund_order`) work; refunded orders have correct status; stock restored if applicable.
  - Disputes: buyers can create; admin can list and update status; no sensitive data leaked across tenants.

- [ ] **Merchant completion flow**
  - Merchant can mark orders “complete” (e.g. `POST /api/merchant/orders/complete`); `fulfilled_at` / `fulfilled_by` (or equivalent) set as designed.
  - Only processing (or eligible) orders can be completed; invalid transitions are rejected.

### Nice-to-have after launch

- [ ] Shipping/tracking fields or integration if required by business.
- [ ] Notify buyer when order is marked complete (e.g. email or in-app).
- [ ] Audit log or history for order status changes for support.

---

## 4) Merchant / admin operations

### Must-do before launch

- [ ] **Approvals flow**
  - Merchant applications: admin can list, review, approve/reject; status and roles update correctly.
  - Store review: pending stores can be approved/rejected; store becomes active or stays pending as intended.

- [ ] **Payouts flow**
  - Payout requests: merchants can request; admin can list and approve/reject.
  - Validate payout IDs (e.g. UUID) in approve/reject APIs; return 400 for invalid IDs to avoid confusing RPC errors.

- [ ] **Ledger sanity**
  - Admin ledger view or export matches expectations; no cross-tenant leakage; balances consistent with orders/refunds/payouts.

- [ ] **Email / notifications**
  - Email outbox (if used): admin can see status (sent/failed/retry); retry and mark-failed behave as expected.
  - In-app notifications: list, read, read-all work; no crash or wrong-user data.

### Nice-to-have after launch

- [ ] Automated emails for key events (e.g. order confirmed, order completed) if not already present.
- [ ] Payout export or report for accounting.
- [ ] Admin alerts for critical failures (e.g. payment webhook repeated failure).

---

## 5) UI / UX final checks

### Must-do before launch

- [ ] **Mobile smoke test**
  - Key flows on a real device or narrow viewport: home → shop → product → cart → checkout → success; orders list → order detail.
  - No horizontal scroll or broken layout; primary actions (Add to cart, Checkout, Pay) are tappable; bottom nav (if used) works.

- [ ] **Desktop smoke test**
  - Same flows on desktop; admin and merchant dashboards load; tables and filters work; no regression from mobile changes.

- [ ] **Empty / error states**
  - Empty cart, empty orders, no search results, failed checkout, failed payment: show clear message and next step (e.g. “Back to shop”, “Try again”).

- [ ] **Text / i18n pass**
  - Customer-facing strings use `t()` and exist in both locales (e.g. `en.ts`, `ar.ts`); no obvious placeholders or missing keys in primary flows.
  - Critical labels (buttons, errors, success) are correct in EN and AR.

- [ ] **Branding pass**
  - App name, logo, and primary color used consistently; legal/footer text (e.g. “All rights reserved”) and any required disclaimers in place.

### Nice-to-have after launch

- [ ] Full a11y pass (focus order, ARIA, contrast).
- [ ] Loading skeletons or consistent spinners on all list/detail pages that still show plain “Loading…”.
- [ ] Replace any remaining hardcoded strings in disputes and merchant onboarding with i18n keys.

---

## 6) Deployment / ops

### Must-do before launch

- [ ] **Vercel env review**
  - All required env vars set in Vercel project (e.g. `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_*`, `POS_COOKIE_SECRET`, `POS_PIN`, payment keys if live).
  - No debug or test-only keys in production; `POS_INSECURE_COOKIES` false (or unset) for production.

- [ ] **Supabase project / env review**
  - Production Supabase project has its own URL and keys; RLS and migrations applied; no dev DB used for production traffic.
  - Auth settings (e.g. redirect URLs, email templates) match production domain.

- [ ] **Logging / monitoring basics**
  - Critical API errors (e.g. 500, payment failures) are logged (e.g. Vercel logs or external service); someone is notified or can inspect.
  - Health check (e.g. `GET /api/health`) works and is monitored if used.

- [ ] **Backup / export awareness**
  - Supabase backups (or point-in-time recovery) are enabled and understood.
  - Admin order export (if present) is sufficient for support/accounting; know where exports are stored and who can access them.

### Nice-to-have after launch

- [ ] Uptime or synthetic checks for main customer and admin entry points.
- [ ] Error tracking (e.g. Sentry) for unhandled client and server errors.
- [ ] Runbook or short doc for “what to do if checkout/payment breaks” and who to contact.

---

## Quick reference: critical code locations

| Concern | Location |
|--------|----------|
| Auth bypass (middleware) | `src/middleware.ts` — `AUTH_BYPASS` |
| Auth bypass (POS) | `src/app/api/pos/trusted-charge/route.ts`, `src/app/api/pos/lookup-card/route.ts` — `AUTH_BYPASS` |
| Pay simulation | `src/app/api/pay/parent/route.ts` → RPC `pay_parent_order_simulation` |
| Checkout / stock | `create_parent_order_from_cart()` in migration 046 |
| Session / cookies | `POS_COOKIE_SECRET`, `POS_INSECURE_COOKIES` in env |
| Admin role check | e.g. `src/app/api/admin/dashboard/route.ts` — get user, then profile.role === 'admin' |

---

## Sign-off (optional)

- [ ] Security / auth reviewed and AUTH_BYPASS off: _______________
- [ ] Payment path (simulation removed or gated; real gateway if live): _______________
- [ ] Orders/fulfillment and merchant completion verified: _______________
- [ ] Merchant/admin flows and payouts validated: _______________
- [ ] UI/UX smoke test (mobile + desktop) done: _______________
- [ ] Deployment env and monitoring in place: _______________

*Complete the must-do items in each section before launch; use nice-to-have to prioritize the first post-launch sprints.*
