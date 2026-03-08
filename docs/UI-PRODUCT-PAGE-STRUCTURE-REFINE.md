# Product page structure refine

This doc describes the product detail page refactor for a stronger marketplace layout (desktop-first, dark premium style). Target route: **`/shop/[id]`** (product by id).

## Files changed

| File | Change |
|------|--------|
| `src/app/shop/[id]/page.tsx` | Added `slug` to store select and to returned store object so the vendor section can link to the store. No DB or API changes. |
| `src/app/shop/[id]/ProductDetailClient.tsx` | Restructured layout: top 3-column area, standalone Description section, About the seller section, Reviews section with clearer hierarchy and review cards, Related products section, buy box spacing refinements. Data type updated to include `store.slug` (optional). |

## Sections added / refined

### 1) Top product area (unchanged 3-column direction)

- **Left:** Product image (existing; rounded-xl, aspect-square).
- **Middle:** Vendor trust block (refined border/padding), product title, product rating line, product info table (Price, Vendor, Availability, Rating). Description was **moved out** of this column into its own section below.
- **Right:** Sticky buy box with price, social proof row, quantity, Add to cart, Buy now, protection text. Spacing and hierarchy refined (padding, label margin, trust line).

### 2) Description section (new standalone section)

- Placed **below** the top 3-column grid.
- Strong section heading: "Description" (uppercase, tracking, muted).
- One clear block: rounded-xl container, good padding and max-width for readability.
- Rendered only when `product.description` is present.
- Data: `product.description` (existing).

### 3) Vendor / About the seller section (new)

- Section title: "About the seller".
- Content from **existing** store data only:
  - Store name
  - Verified badge when `store.is_verified`
  - Store badge (from `getStoreBadge(store.avg_rating, store.reviews_count)`) when available
  - Store rating and review count when `store.reviews_count > 0`
  - "Visit store" CTA when `store.slug` is available (link to `/store/{slug}`).
- No fake or invented data. No "member since" or "created at" (not in current store payload).
- Rendered only when `store` exists.

### 4) Reviews section (refined)

- **Section title:** "Reviews" (uppercase, same style as other sections).
- Same **Product reviews** / **Store reviews** tabs and logic; no behavior changes.
- **Summary:** Rating and count shown in a compact pill next to the tab content heading (product or store).
- **Review cards:** Each review is a card (rounded-xl, border, background) with spacing between cards (`space-y-5`). Rating + date on one line; comment below with relaxed line-height.
- Data: existing `productReviews` and `storeReviews` (avg_rating, reviews_count, latest). Review submission and eligibility logic unchanged.

### 5) Related products section (new)

- Section title: "Related products".
- **No new API or backend.** No product grid is rendered (would require a "related products" or "more from store" API).
- When `store.slug` exists: short line of copy + "Visit store — {store.name}" link to `/store/{slug}`.
- When no store or no slug: copy + "Back to shop" link to `/shop`.
- Keeps the page feeling like a continuation of the marketplace and leaves room to plug in a product grid later when data is available.

### 6) Buy box (refinement only)

- Kept on the right; same contents: price, social proof, quantity, Add to cart, Buy now, protection text.
- Refinements: container padding (p-5 sm:p-6), border opacity, spacing between quantity label and controls, between quantity and buttons (mt-6), and before the protection line (mt-5). No logic changes.

## Data used (existing sources)

- **Product:** id, name, description, price, currency, avg_rating, reviews_count, stock, is_unlimited, image_url (from `products_with_rating` / product + product_reviews).
- **Store:** name, slug (added to select only), is_verified, avg_rating, reviews_count (from `stores` + `store_reviews`).
- **Product reviews:** avg_rating, reviews_count, latest (rating, comment, created_at) from `product_reviews`.
- **Store reviews:** avg_rating, reviews_count, latest from `store_reviews`.
- **Eligibility:** canReviewProduct, eligibleProductOrderId, canReviewStore, eligibleStoreOrderId (from existing review-eligibility API).
- **recentPurchasesCount:** from orders/order_items (existing).

## Design rules applied

- Tailwind only; dark premium marketplace style.
- Rounded-xl for main containers; subtle borders (`border-[rgb(var(--border))]/60` etc.).
- Strong section hierarchy with uppercase, tracking-wider section titles.
- Consistent vertical rhythm (mt-10 between sections).
- Desktop-first; existing mobile behavior preserved.

## Constraints respected

- No backend, API, auth, or DB changes (only added `slug` to an existing store select).
- No cart or checkout logic changes.
- No fake or copied content; no external brand references.
- MyShop identity and existing components preserved.

## Remaining weak points

1. **Related products:** No grid of related or "more from this store" products; section is CTA-only until a related-products (or store-products) API exists.
2. **Store metadata:** "Member since" / store creation date and seller-level copy are not shown because they are not in the current store payload; can be added later if the API exposes them.
3. **Product page by slug:** The route used for this refactor is `/shop/[id]`. The slug-based page at `/shop/products/[slug]` still uses the simpler `ProductDetailContent` and was not restructured; it has no reviews, no vendor section, and no related block.
4. **Reviews pagination:** Review lists show a fixed slice (e.g. latest 10 product / 20 store reviews) with no "Load more" or pagination.
5. **Sticky bar:** The sticky buy bar on scroll is unchanged; could be aligned later with the new section hierarchy if desired.
