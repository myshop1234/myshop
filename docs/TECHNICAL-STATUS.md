# MyShop / myshop-pos — Current Technical Status

Last updated: 2025-03

---

## 1. Completed (finished flows and modules)

| Area | What’s done |
|------|-------------|
| **Auth** | **POS:** Login by PIN (`/login`, `POST /api/auth/login`, logout), iron-session + bcrypt vs `operators`. **Shop/Admin/Merchant:** Supabase Auth signup/signin on `/auth`; session via iron-session + Supabase JWT. |
| **Admin** | Dashboard (stats), Orders (list/export/filters), Stores (list/pending/review), Approvals (merchant applications + store approvals), Finance summary, Disputes (list + update status), Payouts (list/approve/reject), Ledger explorer, Verification (list/review), Prohibited policy (keywords), Email outbox (list/mark-sent/failed/retry), Users list, Merchants list; Refunds via `POST /api/admin/refunds` (RPC `admin_refund_order`). |
| **Merchant** | Onboarding (apply with store name/slug/description), Store (GET/PUT, resubmit), Products (CRUD with validation), Orders (list + mark complete), Balance. |
| **Shop** | Browse products, product detail, cart (add/update/set, one active cart per buyer), Checkout (create parent order from cart), Pay (simulation RPC), POS screen (lookup card, trusted charge). |
| **Other** | Notifications (list, read, read-all), Buyer disputes (list + create), Apply-merchant (redirect to onboarding). |
| **DB / RLS** | Migrations for RLS on profiles, stores, products, orders, order_items, carts, cart_items, parent_orders, disputes, payout_requests, notifications, merchant_applications, email_outbox, refunds, reviews, prohibited_keywords; checkout fix for cart product read; order state (status + payment_status, triggers). |

---

## 2. Partially completed (works but needs hardening)

- **Validation**
  - Admin payouts approve/reject: `id` required but not validated as UUID.
  - Cart add: `productId` not validated as UUID.
  - Refunds: `orderId` UUID validated; `reason` optional with no length/sanitization.
- **Error handling**
  - Many APIs use generic “Failed to…” or 500; not all DB/RPC errors mapped to stable client messages.
  - `GET /api/shop/products` uses admin client, no rate limiting or request validation beyond optional category.
- **i18n**
  - i18n in place (`LocaleProvider`, `t()`, `ar`/`en`); auth and admin dashboard wired. Disputes page and merchant onboarding still have hardcoded strings (e.g. “Loading…”, “Please sign in”, “Application submitted.”).
- **UI**
  - Shop has loading/empty/skeletons; not all admin/merchant lists have consistent loading/empty/error states.

---

## 3. Temporary / mock logic

| Item | Where | What |
|------|--------|------|
| **Shop payment** | `POST /api/pay/parent` → RPC `pay_parent_order_simulation` | Only sets parent/order status to paid; no gateway, no money movement. |
| **POS auth bypass** | `src/app/api/pos/trusted-charge/route.ts`, `src/app/api/pos/lookup-card/route.ts` | `AUTH_BYPASS = true` — uses first active operator instead of session; charge/lookup logic is real, auth is disabled. |
| **Middleware bypass** | `src/middleware.ts` | `AUTH_BYPASS = true` — iron-session check skipped for all routes; no redirect to login, no 401 from middleware. |

No other “mock”/“fake”/“test card” logic found; “simulation” is only in the pay RPC and its usage.

---

## 4. Remaining before production

**Security**

- Set `AUTH_BYPASS = false` in middleware and POS APIs; verify protected routes and 401 behavior.
- Add UUID validation for payout IDs and cart `productId`; sanitize/limit refund `reason`.
- No CSRF layer on state-changing APIs; no global request size/schema (e.g. Zod) on all bodies.
- Rate limiting missing (e.g. login, checkout, pay).

**Real payment**

- Shop: Replace `pay_parent_order_simulation` with real gateway; mark paid only after gateway confirmation.
- POS: Ledger/balance only; no card processor or PCI handling in repo.

**Fulfillment**

- Order flow: pending → processing (on pay) → completed (merchant complete). Fulfillment fields exist (`fulfillment_note`, `fulfilled_at`, `fulfilled_by`); no shipping carrier or tracking flow.
- Harden merchant “complete” (e.g. set `fulfilled_at`/`fulfilled_by`) and document/validate state transitions.

**Edge cases**

- Consistent empty/error/retry UI across admin and merchant lists.
- No rate limiting; no optimistic locking/version checks on orders for concurrent updates.

**UI / polish**

- Consistent loading (skeletons) and error states; optional a11y pass; RTL already supported via locale.

---

## 5. Known risks

1. **AUTH_BYPASS** in middleware and POS — Routes and POS charge/lookup are not protected by PIN/session; must be disabled and tested before production.
2. **Payment is simulated** — Checkout “pay” only updates DB state; no real money; easy to mistake for production-ready.
3. **Payout approve/reject** — Non-UUID `id` accepted; can cause confusing RPC errors or bad state.
4. **Login** — No rate limiting on `POST /api/auth/login`; brute-force risk on PIN.
5. **Config** — `GET /api/config/supabase` returns anon key (documented safe); ensure no service role or other secrets are ever exposed.
6. **Env** — Production must use strong `POS_COOKIE_SECRET`, no `POS_INSECURE_COOKIES`; keep `.env.local.example` in sync.

---

## 6. Recommended next 10 tasks (highest → lowest priority)

1. **Set `AUTH_BYPASS = false` in `src/middleware.ts`** and verify protected routes (redirect to login, 401 for API).
2. **Set `AUTH_BYPASS = false` in POS APIs** (`src/app/api/pos/trusted-charge/route.ts`, `src/app/api/pos/lookup-card/route.ts`) so POS requires valid operator session.
3. **Replace shop payment simulation with real payment** — Integrate gateway; mark orders paid only after confirmation; remove or gate `pay_parent_order_simulation` in production.
4. **Harden `POST /api/admin/refunds`** — Keep UUID for `orderId`; add max length and basic sanitization for `reason`; return 400 for invalid input.
5. **Validate payout IDs as UUID** in `POST /api/admin/payouts/approve` and `POST /api/admin/payouts/reject`; return 400 for non-UUID.
6. **Validate `productId` as UUID** in `POST /api/cart/add`; return 400 for invalid format.
7. **Add rate limiting** — At least for `POST /api/auth/login`, `POST /api/checkout`, and `POST /api/pay/parent`.
8. **Fulfillment** — Ensure merchant “complete” sets `fulfilled_at`/`fulfilled_by`; validate transitions (e.g. processing → completed); add shipping/tracking if required.
9. **Complete i18n** — Disputes and merchant onboarding: replace hardcoded strings with `t()` and add keys in `ar.ts`/`en.ts`.
10. **Consistent loading/error UI** — Skeletons and explicit error/retry on admin and merchant list pages that still use plain “Loading…” or generic error.

---

*Generated from codebase exploration. Re-run audit when adding major features or before production.*
