# Hardening Step 3 — Order / Payment / Fulfillment consistency audit and tightening

**Scope:** Audit and harden the order lifecycle; no UI redesign, no payment gateway integration, simulation retained. Minimal targeted changes only.

---

## 1. Lifecycle states discovered

### parent_orders

| Column   | Values                    | Source                |
|----------|---------------------------|------------------------|
| status   | `pending`, `paid`, `cancelled` | 013_parent_orders_and_checkout.sql |

- **pending:** After checkout (create_parent_order_from_cart). Not yet paid.
- **paid:** After pay_parent_order_simulation (or real payment later).
- **cancelled:** Reserved; no API sets it in this codebase.

### orders (child orders)

| Column         | Values                              | Source                    |
|----------------|-------------------------------------|---------------------------|
| status         | `pending`, `processing`, `completed`, `cancelled` | 020_order_state_machine.sql |
| payment_status | `unpaid`, `paid`, `refunded`        | 020_order_state_machine.sql |

**DB constraints (020):**

- `orders_status_check`: status ∈ { pending, processing, completed, cancelled }.
- `orders_payment_status_check`: payment_status ∈ { unpaid, paid, refunded }.
- `orders_completed_implies_paid`: status = completed ⇒ payment_status = paid.
- `orders_unpaid_not_completed`: payment_status = unpaid ⇒ status ≠ completed.
- `orders_paid_not_cancelled`: payment_status = paid ⇒ status ≠ cancelled.
- Trigger **orders_prevent_paid_to_unpaid_trigger**: blocks changing payment_status from `paid` back to `unpaid`.

**Fulfillment (038):** `fulfillment_note`, `fulfilled_at`, `fulfilled_by` on `orders`.

---

## 2. Allowed transitions (documented)

### Parent order

| From     | To        | How |
|----------|-----------|-----|
| pending  | paid      | pay_parent_order_simulation (or future gateway). |
| pending  | cancelled | Not implemented in current APIs. |
| paid     | —         | No transition out of paid in current design. |

### Child order (status)

| From        | To         | How |
|-------------|------------|-----|
| pending     | processing | pay_parent_order_simulation (bulk update with payment_status → paid). |
| processing  | completed  | Merchant complete API (POST /api/merchant/orders/complete). |
| processing  | cancelled  | Allowed by RLS (021); no API in scope uses it. |
| completed   | —          | No API transitions back; RLS allows update to processing/cancelled (no DB guard). |
| cancelled   | —          | No transition out in current flows. |

### Child order (payment_status)

| From    | To       | How |
|---------|----------|-----|
| unpaid  | paid     | pay_parent_order_simulation (bulk). |
| paid    | refunded | admin_refund_order RPC only (022). Only admin can change payment_status (021 trigger). |
| refunded| —        | No transition out. |

**Duplicate-effect protection already in place:**

- **Pay:** API returns `{ success: true, alreadyPaid: true }` when parent is already paid (no RPC call). New migration 045 makes the RPC itself idempotent (early return when parent already paid).
- **Refund:** `refunds(order_id)` unique constraint; RPC raises “Already refunded” on second call.
- **Payout approve:** RPC selects `status = 'pending'`; after update, second call raises “Payout not found or already processed”.
- **Payout reject:** RPC updates `where status = 'pending'` and checks row count; same message if already processed.
- **Restock on refund (034):** Trigger runs only when `old.payment_status = 'paid'` and `new.payment_status = 'refunded'`; single transition per order.
- **Notify order completed (040):** Fires when `old.status ≠ new.status` and `new.status = 'completed'`; one notification per transition to completed.

---

## 3. Parent / sub-order consistency

- **Checkout:** create_parent_order_from_cart creates one parent (pending) and one child order per store (pending, default unpaid). Totals and cart conversion are consistent.
- **Pay:** pay_parent_order_simulation sets parent to paid and **all** children for that parent to processing + paid in one go. No partial payment of children.
- **Gap:** If an admin refunds one child order, that child becomes payment_status = refunded; the parent remains status = paid. There is no automatic sync of parent status when a child is refunded (e.g. parent → cancelled or “partially_refunded”). Documented as remaining risk; no schema or trigger change in this task.

---

## 4. Fulfillment hardening

- **Schema (038):** `orders` has `fulfillment_note`, `fulfilled_at`, `fulfilled_by` (FK to profiles).
- **Merchant complete API:** Already enforces order is paid and status = processing; then updates `status = 'completed'`, `fulfillment_note`, `fulfilled_at`, `fulfilled_by` in one update. No change to fulfillment fields in this task.
- **Idempotency:** If order is already completed, API now returns `{ success: true }` without updating (no double notification, no duplicate DB write).

---

## 5. Refund / ledger / payout safety (audit summary)

- **admin_refund_order (022):** Checks order exists, payment_status = paid, no existing refund row; then insert refund, set payment_status = refunded, insert ledger reversal lines. Unique on refunds(order_id) prevents double refund.
- **orders_restock_on_refund (034):** Trigger on orders; runs only for payment_status paid → refunded; restocks physical products. Single transition per order.
- **approve_payout_request (016):** Selects payout where status = 'pending'; updates to approved and sets reviewed_at/reviewed_by. Second call fails with “Payout not found or already processed”.
- **reject_payout_request (016):** Updates where status = 'pending'; row count check; same message if already processed.
- No changes made to refund, ledger, or payout logic; only documented.

---

## 6. Changes made in this task

| Item | Change |
|------|--------|
| **pay_parent_order_simulation** | New migration **045_pay_simulation_idempotent.sql**: if parent is already paid, function returns immediately without updating parent or children. Keeps behavior identical for first call; makes repeated calls safe. |
| **POST /api/merchant/orders/complete** | If order.status is already `completed`, return `{ success: true }` without performing update. Prevents duplicate completion and duplicate notify_order_completed trigger. |

No schema changes beyond the existing tables/columns. No changes to AUTH_BYPASS, payment simulation removal, or UI.

---

## 7. Remaining risks

- **Parent vs child refund:** Parent can stay “paid” while one or more children are refunded; no automatic parent status or aggregate state.
- **Status rollback:** Once an order is completed, only RLS limits who can update; there is no DB trigger preventing status from being set back to processing/cancelled (e.g. by a bug or direct DB access). Consider a trigger “once completed, only admin can change status” in a future step.
- **Concurrent pay:** Two simultaneous pay calls for the same parent could both pass the “already paid” check before either commits; migration 045 reduces the window by doing the check inside the RPC; API already short-circuits when parent is paid. For strict concurrency, use row locking or a single UPDATE with a WHERE status = 'pending' and check row count.
- **Simulation only:** Payment is still simulated; no real money movement. Replace with gateway and mark paid only after confirmation.

---

## 8. Places still relying on simulated payment

| Location | Usage |
|----------|--------|
| **POST /api/pay/parent** | Calls `pay_parent_order_simulation` to set parent + children to paid/processing. |
| **supabase/migrations/020_order_state_machine.sql** | Defines pay_parent_order_simulation (status updates only). |
| **supabase/migrations/045_pay_simulation_idempotent.sql** | Same RPC with idempotent guard; still simulation. |

No other code paths set order or parent order payment state for shop checkout.

---

## 9. Recommended next hardening step (before UI)

1. **Real payment integration:** Replace (or gate) `pay_parent_order_simulation` with a flow that marks orders paid only after gateway confirmation; keep simulation for dev/test.
2. **Optional DB guard:** Add a trigger on `orders` to prevent status from changing away from `completed` unless the updater is admin (e.g. check via a small SECURITY DEFINER helper that reads profile role).
3. **Optional parent/refund consistency:** When all children of a parent are refunded, consider updating parent status to `cancelled` (or a dedicated state) via trigger or RPC, and document behavior.
4. **Concurrency (optional):** In pay RPC, use `SELECT ... FOR UPDATE` on the parent row so only one pay succeeds per parent, or use a single UPDATE parent_orders SET status = 'paid' WHERE id = ... AND status = 'pending' RETURNING id and treat 0 rows as “already paid”.
