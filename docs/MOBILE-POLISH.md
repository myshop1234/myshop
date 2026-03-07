# Mobile Polish Pass — Customer-Facing Marketplace

This document summarizes the mobile-focused UI polish applied across customer-facing marketplace pages. All changes use **Tailwind only**; no API, backend, routing, auth, or business logic was modified.

---

## Pages Adjusted

| Page | Path | Notes |
|------|------|--------|
| Homepage | `/` | Header, hero, search, categories, featured products, trust, footer |
| Shop | `/shop` | Layout (ShopLayoutClient), marketplace toolbar (ShopMarketplaceLayout), product grid (ProductCard) |
| Product detail (slug) | `/shop/products/[slug]` | ProductDetailContent — image, info, buy box |
| Product detail (id) | `/shop/[id]` | ProductDetailClient — same + reviews, sticky buy bar |
| Shop cart | `/shop/cart` | Cart list, quantity controls, checkout/continue links |
| App cart / checkout | `/cart` | Cart list, quantity controls, checkout button |
| Checkout success | `/checkout/success` | Order ID, Pay now, View orders |
| Orders list | `/orders` | Table, Open dispute, inline review controls |
| Order detail | `/orders/[id]` | Meta, items table, store/product review forms |

---

## Main Mobile Issues Fixed

### 1. Spacing and overflow
- **Root:** `overflow-x-hidden` and `min-w-0` on `body` and main page wrappers to prevent horizontal scroll.
- **Containers:** `min-w-0` on flex/grid children (headers, main content, product cards, buy box area) so content doesn’t force overflow.
- **Text:** `break-words` / `break-all` on product names, cart item names, order IDs, and long headings to avoid clipped text.

### 2. Mobile hierarchy and layout
- **Titles:** Responsive scaling (e.g. `text-2xl` → `sm:text-3xl` or `text-xl` → `sm:text-2xl` → `lg:text-3xl`) on key headings.
- **Hero CTAs (home):** Full-width stacked on small screens (`flex-col gap-3`), then inline on `sm:`.
- **Search (home):** Form stacks on mobile (search input + full-width search button), then row on `sm:`.
- **Shop toolbar:** Filter/sort row uses `flex-wrap` and `min-w-0`; search input has `min-w-0 flex-1` and larger tap height on mobile (`py-3`).

### 3. Navigation and header
- **Home header:** Tighter padding and gap on mobile (`py-3`, `gap-2`), cart icon and nav links with at least 44px touch targets.
- **Shop header:** Same; all icon buttons and cart link use `min-h-[44px] min-w-[44px]` (or `h-11 w-11`). Secondary nav uses `flex-wrap` and `min-w-0`.

### 4. Forms and controls (touch-friendly)
- **Quantity controls:** Product detail and both cart pages use `min-h-[44px] min-w-[44px]` (or `h-11`) for +/- buttons and taller inputs where needed.
- **Selects/inputs:** Shop sort select and orders review select use `min-h-[44px]` and `text-base` on mobile; shop search and filter checkboxes use larger tap areas.
- **Primary actions:** Add to cart, Buy now, Checkout, Pay now, Continue shopping, Checkout (shop cart) use `min-h-[48px]` and full-width on mobile where appropriate (`w-full sm:w-auto`).
- **Orders:** “Open dispute” and review Submit buttons use `min-h-[44px]`; rating buttons in order detail review forms use 44px targets on mobile.

### 5. Product and cart
- **ProductCard:** `min-w-0` on card root so grid items don’t overflow.
- **Product detail buy box:** Buttons and quantity row unchanged in behavior; touch targets and full-width buttons ensured.
- **Sticky buy bar (product [id]):** Safe area padding with `pb-[max(0.75rem,env(safe-area-inset-bottom))]`; inner flex has `min-w-0`.
- **Cart item rows:** Item name has `break-words`; quantity controls and Remove are touch-sized; primary actions full-width on small screens on `/shop/cart`.

### 6. Checkout success and orders
- **Checkout success:** Container has `min-w-0`; order ID in `<code>` already has `break-all`; “Pay now” and links are full-width / touch-friendly.
- **Orders list:** Container and title responsive; table remains in `overflow-x-auto` with `min-w-[500px]` (horizontal scroll on small screens by design).
- **Order detail:** Back link and headings responsive; review forms use touch-friendly rating buttons and submit buttons.

---

## Desktop Layout

- All changes are additive (responsive classes) or apply to both viewports where safe (e.g. `min-w-0`, `break-words`).
- No desktop-only layouts were removed or degraded; `sm:`, `md:`, and `lg:` are used to preserve or improve desktop UI.

---

## Remaining Known Mobile Limitations

1. **Orders list table**  
   Table has `min-w-[500px]` inside `overflow-x-auto`. On narrow viewports users must scroll horizontally to see all columns. A future enhancement could add a mobile card layout for list items.

2. **Order detail items table**  
   Same pattern: `min-w-[400px]` with horizontal scroll. Optional future improvement: card layout for line items on small screens.

3. **Shop header search**  
   Search is hidden on small screens (`hidden sm:block`). Mobile users rely on the marketplace toolbar search or navigate to `/shop` and use the in-page search there.

4. **Product detail sticky buy bar**  
   Only appears when the hero scrolls out of view (product `[id]` page). Safe area and touch targets are in place; very small viewports may still feel tight depending on device.

5. **Review modal (product [id])**  
   Star rating buttons in the modal are not explicitly sized to 44px; modal is centered and scrollable. Consider increasing tap targets in a follow-up if needed.

---

## Files Touched (summary)

- `src/app/layout.tsx` — body overflow/min-width
- `src/app/HomePageView.tsx` — header, hero, search, categories, CTAs, footer
- `src/app/shop/ShopLayoutClient.tsx` — wrapper, header row, secondary nav, main
- `src/app/shop/ShopMarketplaceLayout.tsx` — toolbar, filters, sort, search input
- `src/app/shop/ProductCard.tsx` — card root min-width
- `src/app/shop/products/[slug]/ProductDetailContent.tsx` — container, back link, title, quantity, buy box buttons
- `src/app/shop/[id]/ProductDetailClient.tsx` — container, back link, title, quantity, buy box, sticky bar
- `src/app/shop/cart/page.tsx` — container, title, item name, quantity/remove, action links
- `src/app/cart/page.tsx` — container, title, cart rows, quantity controls, checkout button
- `src/app/checkout/success/page.tsx` — container, heading, Pay now button
- `src/app/orders/page.tsx` — container, title, dispute/review controls
- `src/app/orders/[id]/page.tsx` — container, back link, heading, review forms (StoreReviewForm, ProductReviewForm)
