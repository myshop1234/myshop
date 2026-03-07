# Mobile UI Phase 2 — Product, Cart, Checkout & Orders Polish

This document summarizes the second-phase mobile polish for the conversion flow: product page, cart, checkout success, and orders. All changes use **Tailwind only**; no backend, API, auth, or routing logic was modified. Desktop behavior is preserved.

---

## Pages / Components Adjusted

| Page | Path | Changes |
|------|------|--------|
| Product detail (slug) | `/shop/products/[slug]` | `ProductDetailContent.tsx` — mobile spacing, tighter grid gap, vendor/table/description padding, buy box padding and typography |
| Product detail (id) | `/shop/[id]` | `ProductDetailClient.tsx` — same layout spacing; sticky buy bar backdrop and padding |
| App cart | `/cart` | Item rows stack on mobile (flex-col); spacing and typography; subtotal box; stronger Checkout CTA and Continue shopping as button |
| Shop cart | `/shop/cart` | Same pattern: stacked rows on mobile, totals, CTA prominence |
| Checkout success | `/checkout/success` | Tighter padding; order ID in code block; Pay now and View orders as full-width buttons on mobile; missing-order state styled |
| Orders list | `/orders` | **Mobile card layout**: below `md`, orders shown as tappable cards (id, total, date, status badges, “View order”); table remains for desktop |
| Order detail | `/orders/[id]` | **Mobile item cards**: line items as cards on mobile; table on desktop; status badges and meta section padding; review sections and Back link touch-friendly |

---

## Major Mobile UX Fixes

### 1. Product page (mobile-first feel)
- **Spacing:** Reduced outer padding on small screens (`px-3 py-4`), grid gap `gap-5` on mobile vs `gap-8` on sm+.
- **Image:** Slightly taller min-height on mobile (`min-h-[220px]`) so the image block feels prominent.
- **Vendor block & info table:** Less padding on mobile (`px-3 py-2.5`, table cells `py-2.5 pl-3`); description block same idea.
- **Buy box:** Padding `p-4` on mobile, `p-5` on sm+; price and action spacing adjusted so quantity and buttons don’t feel crowded.
- **Sticky bar ([id] only):** Bottom buy bar uses `backdrop-blur-md` and adjusted padding for clarity.

### 2. Cart (both `/cart` and `/shop/cart`)
- **Item rows:** On mobile, each row is a vertical stack (name/price on top, quantity controls + line total + remove below) so nothing is cramped; on sm+ rows stay horizontal.
- **Spacing:** `space-y-3` on mobile, `space-y-4` on sm; card padding `p-4` mobile, `p-5` sm.
- **Totals:** Slightly smaller text on mobile with consistent padding; section stands out without crowding.
- **CTAs:** Checkout button `min-h-[52px]` on mobile with `py-3.5`; “Continue shopping” is a full-width secondary button (border + background) for easy tap.

### 3. Checkout success
- **Hierarchy:** Tighter section spacing; order ID in a `<code>` block with background for readability.
- **Pay now:** Full-width, taller button on mobile (`min-h-[52px]`, `text-base font-semibold`).
- **View orders:** On mobile, full-width button style (border primary, background tint); on sm+ inline link.
- **Missing order:** Container and link use same mobile-friendly padding and button style.

### 4. Orders list
- **Mobile cards:** Below `md`, each order is a **card** linking to `/orders/[id]`: order id, total, date, payment/status badges, “View order →”. No horizontal scroll; cards are tappable and readable.
- **Desktop:** Table unchanged; shown with `hidden md:block`; mobile cards are `md:hidden`.

### 5. Order detail
- **Status badges:** Slightly larger tap area (`py-1.5`) and consistent spacing.
- **Meta section:** `p-4` on mobile, `p-6` on sm.
- **Line items:** On mobile, **cards** per item (product name, qty × unit price, line total); on sm+ the table is shown. Avoids horizontal scroll and keeps items readable.
- **Review sections:** Reduced padding on mobile (`p-4`).
- **Back to orders:** On mobile, full-width button-style link; on sm+ inline link.

### 6. Sticky / prominent actions
- **Product [id]:** Existing sticky bottom buy bar kept; styling improved with backdrop and padding.
- **Product [slug]:** No new sticky bar (single column stack); buy box remains in flow with improved spacing.
- **Cart/checkout:** Primary actions (Checkout, Pay now) are full-width and taller on mobile; no new sticky bars.

---

## Remaining Weak Spots Before Release

1. **Orders list — dispute & review on mobile:** Dispute and “Rate” are only in the desktop table. On mobile, users open the order detail to act; consider adding “Open dispute” / “Rate” to the order detail page if those actions should be one tap from the list on mobile.

2. **Shop cart vs app cart:** Two cart UIs (`/shop/cart` and `/cart`) are both polished; ensure users understand that “Checkout” from shop cart goes to `/cart` for payment flow.

3. **Checkout success — order ID copy:** Order ID is in a `<code>` block with `break-all`; no “Copy” button yet. Could be added in a later pass.

4. **Product [slug] sticky CTA:** Only the [id] product page has a sticky bottom bar on scroll. The [slug] page could get a similar sticky “Add to cart”/price bar on mobile if metrics show drop-off below the fold.

5. **Order detail — dispute from list:** If a user wants to open a dispute from the orders list on mobile, they must open the order first. The desktop table shows “Open dispute” inline; behavior is consistent but the path is longer on mobile.

6. **RTL and long labels:** Status/payment labels and “View order” text have been kept short; very long translations could still wrap. Monitor in AR.

---

## Files Touched

- `src/app/shop/products/[slug]/ProductDetailContent.tsx`
- `src/app/shop/[id]/ProductDetailClient.tsx`
- `src/app/cart/page.tsx`
- `src/app/shop/cart/page.tsx`
- `src/app/checkout/success/page.tsx`
- `src/app/orders/page.tsx`
- `src/app/orders/[id]/page.tsx`

No new components; all updates are Tailwind class and layout (conditional mobile cards/table) only.
