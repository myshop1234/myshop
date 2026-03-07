# Mobile UI Phase 1 — Mobile-First Marketplace Experience

This document summarizes the first-phase mobile UI improvements for the customer-facing marketplace. All changes use **Tailwind only**; no backend, API, auth, or routing logic was modified. Desktop layout is preserved.

---

## Pages / Components Changed

| Area | File(s) | Changes |
|------|--------|--------|
| **Bottom nav** | `src/app/components/MobileBottomNav.tsx` (new), `CustomerMobileNavWrapper.tsx` (new), `layout.tsx` | Sticky bottom nav on customer routes; wrapper adds bottom padding when nav is visible |
| **Home** | `src/app/HomePageView.tsx` | Shorter hero, compact header & search, 3-col category tap targets, 2-col featured products, 2-col trust section |
| **Shop** | `src/app/shop/ShopLayoutClient.tsx` | Mobile: two-row header (logo + theme/lang/cart, then full-width search); desktop unchanged |
| **Shop grid** | `src/app/shop/page.tsx`, `loading.tsx` | 2-column grid on mobile with `gap-3`, 4-col on xl |
| **Product cards** | `src/app/shop/ProductCard.tsx` | Tighter content on mobile (smaller text, less min-height, smaller padding) so image area feels more prominent |
| **Messages** | `src/messages/en.ts`, `ar.ts` | Added `navAccount` for bottom nav “Account” label |

---

## Bottom Nav Behavior

- **Visibility:** Rendered only on **customer routes**: `/`, `/shop`, `/shop/*`, `/cart`, `/checkout`, `/orders`, `/orders/*`, `/auth`, `/auth/*`. Hidden on merchant/admin and other routes.
- **Breakpoint:** Shown only on viewports **below `md`** (`md:hidden`). Desktop layout is unchanged.
- **Position:** `fixed bottom-0 left-0 right-0`, with `pb-[env(safe-area-inset-bottom)]` for notched devices.
- **Items:** Home, Shop (All Products), Cart, Orders (My orders), Account. Each has an icon and label; active item uses primary color.
- **Touch targets:** Each item is at least 56px tall with flex layout for comfortable tapping.
- **Content padding:** `CustomerMobileNavWrapper` adds `pb-20 md:pb-0` to the main content when the nav is visible so content is not hidden behind the bar.

---

## Main Mobile UX Improvements

### 1. Mobile bottom navigation
- One-tap access to Home, Shop, Cart, Orders, and Account from any customer page.
- Clear active state; nav does not appear on desktop or non-customer pages.

### 2. Header and search
- **Home:** Smaller logo and padding on mobile; “Become a seller” hidden on mobile to reduce crowding; single compact search bar with smaller touch height.
- **Shop:** Mobile header is two rows: (1) logo + theme + language + cart, (2) full-width search. Desktop keeps single row with inline search and all actions.

### 3. Home sections
- **Hero:** Less vertical padding and smaller title/paragraph on mobile; CTAs unchanged.
- **Search:** Tighter section padding and a single compact search row.
- **Categories:** 3 equal columns with `min-h-[80px]`, smaller icon and label on mobile, `active:scale-[0.98]` for tap feedback.
- **Featured products:** 2-column grid on mobile with `gap-3` for an app-like layout.
- **Trust:** 2-column grid on mobile with smaller gap and section padding.

### 4. Shop grid and cards
- **Grid:** 2 columns on mobile (`grid-cols-2 gap-3`), then 2 on `md`, 4 on `xl`.
- **ProductCard:** On mobile, content block has smaller padding, lower min-height, and smaller font sizes so the image (1:1 aspect) feels more prominent; desktop styling unchanged.

### 5. Touch friendliness
- Bottom nav items use large tap areas (min 56px).
- Category and CTA buttons use at least 44px height where applicable.
- No new cramped controls; existing touch targets from the previous mobile polish pass are kept.

---

## Remaining Mobile Considerations

1. **Shop header mobile search:** The mobile search bar in the shop header is presentational (no submit/redirect yet). Search behavior is still driven by the marketplace toolbar search below the header when the user is on `/shop`.
2. **Bottom nav “Account”:** Links to `/auth`. If a dedicated profile/dashboard route is added later, the nav link can be updated.
3. **Cart link:** Bottom nav “Cart” goes to `/cart` (checkout cart). `/shop/cart` is still available; when on `/shop/cart`, the bottom nav highlights “Cart” so both cart pages feel connected.
4. **RTL:** Bottom nav uses the same layout (icons + labels); RTL is handled by the root `dir` from locale; no extra RTL-specific nav changes in this phase.
5. **Trust section on mobile:** Four cards in a 2×2 grid; text may feel tight on very small screens; could be revisited in a later pass (e.g. horizontal scroll or single column).

---

## Design References

- **OffGamers-style:** Dense but clear product browsing; 2-column grid and prominent product area on mobile.
- **ZainCash-style:** Clean spacing and simplicity; shorter hero, compact header, and clear primary actions without crowding.

Desktop layout and behavior are unchanged; all new or modified styles are mobile-first or responsive (Tailwind breakpoints) only where needed.
