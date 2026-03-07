# Hardening Step 4 — Stock safety guard for order creation

**Scope:** Prevent oversell at checkout by validating product stock before creating orders. No payment or UI changes.

---

## 1. Where stock validation happens

**Location:** Database function `create_parent_order_from_cart()` (migration **046_checkout_stock_validation.sql**).

**When:** After the cart is resolved and before any rows are inserted into `parent_orders`, `orders`, or `order_items`.

**Logic:**

1. Cart and auth checks are unchanged (active cart for buyer, cart not empty).
2. **Lock** all products that appear in the cart:
   - `SELECT ... FROM products p WHERE p.id IN (cart product_ids) FOR UPDATE`
   - Holds row locks until the transaction commits or rolls back.
3. **Validate** per product:
   - For each `product_id` in the cart, sum cart quantity (same quantity that will be used for `order_items`).
   - Read `products.stock` and `products.is_unlimited` for that product.
   - If `is_unlimited` is false and `stock < requested_quantity`, raise exception `'Insufficient stock'`.
4. If validation passes, the rest of the function is unchanged: create parent order, create one child order per store, insert order_items, update parent total, mark cart converted.

**Products with `is_unlimited = true`:** Not checked against stock (stock may be null per schema). They always pass validation.

**Exception:** A single message `'Insufficient stock'` is raised; it does not name the product. The checkout API (`POST /api/checkout`) maps this RPC error to a 400 response with body `{ "error": "Insufficient stock" }`.

---

## 2. How race conditions are mitigated

- **Same transaction:** Validation and order creation run in one transaction. Locks are taken at the start of the critical section (before validation) and held until commit.
- **Row locking:** `FOR UPDATE` on the product rows prevents another concurrent `create_parent_order_from_cart` (or any other transaction that locks those rows) from passing its own stock check for the same products until the first transaction commits or rolls back. So two checkouts for the same limited product cannot both pass the check; one will see up-to-date stock after the other commits.
- **No gap between check and insert:** We do not commit between the stock check and the insert of order_items; the lock is held across both. So stock cannot be sold in between.

**Limitation:** Lock ordering is by product id (order of rows returned by `IN (...)`). If other code updates products in a different order, deadlocks are possible. In this codebase only this function and the restock-on-refund trigger touch product stock; restock locks the order row, not the product row first, so deadlock risk is low but not zero if more triggers are added later.

---

## 3. Consistency with existing triggers

- **No stock deduction at checkout:** There is no trigger or logic that decrements `products.stock` when orders or order_items are created. This task does not add any.
- **Restock on refund (034):** When an order’s `payment_status` changes from `paid` to `refunded`, trigger `orders_restock_on_refund` adds back quantity to `products.stock` for physical, non-unlimited products. That behavior is unchanged.
- **Cart RPCs (031, 032):** `cart_add_item` does not check stock; `cart_set_item` caps quantity to stock and raises `'Out of stock'` when stock is 0. Checkout validation is an additional guard at order creation time.

---

## 4. Limitations

- **Single exception message:** The function raises `'Insufficient stock'` without indicating which product or how short. UI or API could be extended later to parse or replace with a richer message.
- **No reserve-before-pay:** Stock is only checked at checkout (order creation). Between checkout and pay, another flow (e.g. another user’s checkout) could still reduce stock if we later add deduction at checkout; currently there is no deduction, so stock is unchanged until refund.
- **Lock scope:** Only products in the current cart are locked. If the same product is in two carts and two checkouts run concurrently, both lock that product; one succeeds and the other fails with `'Insufficient stock'` if there is not enough for both.
- **Schema:** No schema changes. Uses existing `products.stock` and `products.is_unlimited` (029).

---

## 5. Safety constraints (unchanged)

- Payment logic and UI were not modified.
- No refactors to unrelated modules.
- Behavior remains backward compatible: carts that pass the new check complete as before; carts that would oversell now fail at checkout with a clear error instead of creating orders.
