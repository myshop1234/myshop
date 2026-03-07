# Hardening Step 1 — Input validation (no UI, no payment changes)

**Scope:** Tighten input validation in existing API routes. No business-logic or UI changes. No `AUTH_BYPASS` or payment-simulation changes.

---

## Routes changed

| Route | File | Changes |
|-------|------|---------|
| **Admin payouts approve** | `src/app/api/admin/payouts/approve/route.ts` | Request body `id` validated as UUID; 400 if missing or invalid. |
| **Admin payouts reject** | `src/app/api/admin/payouts/reject/route.ts` | Request body `id` validated as UUID; 400 if missing or invalid. |
| **Cart add** | `src/app/api/cart/add/route.ts` | `productId` validated as UUID; `quantity` must be integer 1–10000; 400 for invalid. |
| **Cart set** | `src/app/api/cart/set/route.ts` | `productId` already UUID; `quantity` now must be integer 0–10000 (max guard added). |
| **Cart update** | `src/app/api/cart/update/route.ts` | `cartItemId` and `productId` (when present) validated as UUID; `quantity` integer 0–10000; 400 for invalid. |
| **Admin refunds** | `src/app/api/admin/refunds/route.ts` | `orderId` already UUID; `reason` now **required**, trimmed, non-empty, max 500 chars; 400 for invalid. |
| **Shared helper** | `src/lib/api-errors.ts` | Added `isValidUUID()` (and UUID regex) for reuse. |

**Not changed:** `POST /api/merchant/payouts/request` — already validates `amount` as a positive number; no IDs in body. No other payout or payment routes modified.

---

## Validations added

1. **Payout (admin approve/reject)**  
   - `id`: required, must be a valid UUID (RFC-style hex with hyphens).  
   - Response: `400` with `{ "error": "id is required and must be a valid UUID" }` when invalid or missing.

2. **Cart add**  
   - `productId`: required, must be a valid UUID.  
   - `quantity`: required, must be an integer in `[1, 10000]`.  
   - Response: `400` with a single descriptive message for the first failing field.

3. **Cart set**  
   - `productId`: unchanged (already UUID).  
   - `quantity`: must be an integer in `[0, 10000]` (max 10000 added).  
   - Response: `400` if quantity out of range.

4. **Cart update**  
   - `cartItemId` and/or `productId`: when provided, must be valid UUIDs. At least one required.  
   - `quantity`: when provided, must be an integer in `[0, 10000]`; omitted treated as `0`.  
   - Response: `400` for invalid or missing IDs, or invalid quantity.

5. **Admin refunds**  
   - `orderId`: unchanged (already UUID).  
   - `reason`: **required**, trimmed; rejected if empty or longer than 500 characters.  
   - Response: `400` for missing/invalid `orderId`, or invalid `reason`.

All error responses use the existing `jsonError()` helper: `{ "error": "<message>" }` and optional `debug` when `DEBUG_API=1`. Status codes: 400 invalid input, 401 unauthorized, 403 forbidden, 404 not found, 500 internal error (unchanged).

---

## Assumptions

- **UUID format:** Same as existing usage in the codebase (e.g. disputes, merchant-applications): 8-4-4-4-12 hex with hyphens, case-insensitive.
- **Quantity cap (10000):** Chosen as a sane per-line upper bound; can be tuned later if needed.
- **Refund reason required:** API now requires a non-empty reason (max 500 chars). Existing admin UI that sent optional reason will need to require the field to avoid 400s (UI change is out of scope for this step).
- **Cart update quantity default:** When `quantity` is omitted, it is treated as `0` (remove item) to keep previous behavior for delete flows.

---

## Existing requests already in place (not duplicated here)

- **Technical status:** See `docs/TECHNICAL-STATUS.md` for overall completed/partial/mock items and recommended next tasks.
- **Recommended validations:** TECHNICAL-STATUS and the “next 10 tasks” already listed payout UUID validation, cart `productId` UUID, refund reason hardening; this step implements those.

---

## Remaining related gaps (out of scope for this step)

- **Rate limiting:** Not added; recommended for login, checkout, and pay routes.
- **Other admin routes:** Other admin endpoints (e.g. verification review, stores review, email-outbox mark-sent) may accept IDs; only payout approve/reject and refunds were in scope.
- **Request body size / schema:** No global request size limit or Zod (or similar) schema applied to all bodies.
- **Admin refund UI:** Refund form should require and submit a non-empty reason so it does not receive 400 from the hardened API.
