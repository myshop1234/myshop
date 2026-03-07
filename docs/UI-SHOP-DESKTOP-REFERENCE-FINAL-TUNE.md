# /shop Desktop — Reference Final Tune

Refinements applied to the /shop desktop page to improve density, sizing, visual rhythm, alignment, and control proportions without changing layout structure, backend, or mobile. No reference image was attached; tuning was applied per the written spec (density, compactness, alignment, card presentation).

---

## Files changed

| File | Scope |
|------|--------|
| `src/app/shop/ShopLayoutClient.tsx` | Top shell, secondary nav, main padding |
| `src/app/shop/ShopMarketplaceLayout.tsx` | Hero, sort/apply row, sidebar, section header bar, content area |
| `src/app/components/SidebarFilters.tsx` | Sidebar filter blocks, labels, buttons, spacing |
| `src/app/shop/ProductCard.tsx` | Card content block, typography, placeholder icon size |
| `src/app/shop/page.tsx` | Product grid gap |
| `src/app/shop/loading.tsx` | Skeleton grid gap |
| `src/app/shop/SkeletonCard.tsx` | Content block min-height and padding |
| `src/app/shop/ProductCardSkeleton.tsx` | Content block min-height and padding |

---

## What was refined

### 1) Top shell
- Header row: `py-2.5` → `py-2`, `gap-4` → `gap-3`, `gap-2` → `gap-1.5`.
- Logo: `text-[1.125rem]` / `sm:text-xl` / `md:text-2xl` → `text-[1.0625rem]` / `sm:text-lg` / `md:text-xl`.
- Search (desktop): `rounded-lg` → `rounded-md`, `py-1.5 pl-3 pr-1.5` → `py-1 pl-2.5 pr-1`, input `py-1` → `py-0.5`.
- Search submit button: `px-3 py-1.5` → `px-2.5 py-1`, `text-[0.8125rem]` → `text-[0.75rem]`.
- Right actions: `gap-3` → `gap-2`; points pill: `px-3 py-1.5` → `px-2.5 py-1`, `text-[0.8125rem]` → `text-[0.75rem]`.

### 2) Secondary nav row
- Container: `py-2` → `py-1.5`, `gap-x-2 gap-y-1` → `gap-x-1.5 gap-y-0.5`.
- Nav items: `px-2.5 py-1.5` → `px-2 py-1`, `text-[0.9375rem]` / `md:text-base` → `text-[0.8125rem]` / `md:text-sm`; icons `h-3.5 w-3.5` / `h-3 w-3` → `h-3 w-3` / `h-2.5 w-2.5`.
- Store / My orders: `gap-1.5` → `gap-1`, `px-2.5 py-1.5` → `px-2 py-1`, `text-[0.8125rem]` → `text-[0.75rem]`, icon `h-3.5 w-3.5` → `h-3 w-3`.

### 3) Main header area (hero)
- Section: `py-6` / `md:py-8` / `lg:py-10` → `py-4` / `md:py-5` / `lg:py-6`; sticky `top-20` → `top-[3.25rem]`; inner `gap-4` → `gap-3`.
- H1: `text-[1.5rem]` / `sm:text-3xl` / `md:text-4xl` / `lg:text-5xl` → `text-[1.25rem]` / `sm:text-2xl` / `md:text-3xl` / `lg:text-4xl`.
- Controls row: `gap-2` → `gap-1.5`; controls `min-h-8` → `min-h-7`, `px-2.5 py-1.5` → `px-2 py-1`, `text-[0.8125rem]` → `text-[0.75rem]` where applicable; checkboxes `h-3.5 w-3.5` → `h-3 w-3`; results count `py-1` → `py-0.5`, `text-[0.75rem]` → `text-[0.6875rem]`.

### 4) Sidebar
- Aside: `w-[220px]` → `w-[200px]`, `px-3 py-4` → `px-2.5 py-3`.
- Search input: `mb-3` → `mb-2`, `py-2 pl-3 pr-2` → `py-1.5 pl-2.5 pr-1.5`, `text-[0.9375rem]` / `md:text-base` → `text-[0.8125rem]` / `md:text-sm`, `rounded-md` → `rounded`.
- SidebarFilters: `space-y-4` → `space-y-3`; section blocks `rounded-lg p-2` → `rounded-md p-1.5`; section headings `text-[10px]` → `text-[9px]`, `mb-1.5` / `mb-1` → `mb-1` / `mb-0.5`; row buttons `px-2 py-2 text-xs` → `px-1.5 py-1.5 text-[0.6875rem]`; category/option links `px-2 py-1.5 text-[0.8125rem]` → `px-1.5 py-1 text-[0.75rem]`; count badges `min-w-[1.5rem]` / `text-xs` → `min-w-[1.25rem]` / `text-[0.6875rem]`; Vendors button `text-[0.9375rem] font-bold` → `text-[0.8125rem] font-semibold`; Apply button `px-3 py-2 text-sm` → `px-2.5 py-1.5 text-[0.8125rem]`; Filters heading row `mb-2 pb-2` → `mb-1.5 pb-1.5`, title `text-[0.9375rem]` → `text-[0.8125rem]`, Clear `px-2 py-1 text-xs` → `px-1.5 py-0.5 text-[0.6875rem]`; chevron box `h-6 w-6` → `h-5 w-5` where applicable.

### 5) Section header bar
- Container: `mb-4` → `mb-3`, `rounded-xl` → `rounded-lg`, `px-4 py-2` / `md:px-5 md:py-2.5` → `px-3 py-1.5` / `md:px-4 md:py-2`.
- Label: `text-[0.8125rem]` / `md:text-sm` → `text-[0.75rem]` / `md:text-sm`.

### 6) Content area and grid
- Main content: `py-2 md:py-4 md:pl-6` → `py-2 md:py-3 md:pl-5`.
- Sidebar | grid row: `pt-4 md:pt-5` → `pt-3 md:pt-4`, `gap-4` → `gap-3`.
- Product grid (`page.tsx`): `gap-3` → `gap-2.5 md:gap-3`.
- Loading skeleton grid: `gap-3 sm:gap-4` → `gap-2.5 md:gap-3`.

### 7) Product cards
- Content block: `min-h-[90px]` / `sm:min-h-[100px]` / `md:min-h-[110px]` → `min-h-[80px]` / `sm:min-h-[88px]` / `md:min-h-[92px]`; `gap-1` / `md:gap-1.5` → `gap-0.5` / `md:gap-1`; `p-3` / `md:p-3.5` → `p-2.5` / `md:p-3`.
- Title: `text-[0.9375rem]` / `md:text-base` / `lg:text-lg` → `text-[0.8125rem]` / `md:text-sm` / `lg:text-base`.
- Store line: `text-[0.75rem]` → `text-[0.6875rem]`.
- Store badge: `px-2` → `px-1.5`, `text-[0.75rem]` → `text-[0.6875rem]`.
- Price: `text-[0.8125rem]` / `sm:text-sm` / `md:text-base` → `text-[0.75rem]` / `sm:text-[0.8125rem]` / `md:text-sm`.
- Placeholder icon (📦): `text-5xl` / `sm:text-6xl` → `text-4xl` / `sm:text-5xl`.
- Skeleton cards: content block aligned to same min-heights and padding as ProductCard.

### 8) Main content padding
- `<main>`: `pt-4 pb-8` / `sm:pt-6` / `md:pt-6 md:pb-10` → `pt-3 pb-6` / `sm:pt-4` / `md:pt-4 md:pb-8`.

---

## What remains different from a “reference” and why

- **No reference image was provided.** All changes were driven by the written brief (density, compactness, alignment, card proportions). If a specific reference is added later, a second pass can align to it.
- **MyShop identity kept:** Logo “MyShop”, existing nav labels (Categories, All products, Sell, Support, Others, Store, My orders), and all real data (products, cart, filters) are unchanged.
- **Structure unchanged:** Same sections (top bar, secondary nav, hero with title + sort/apply/clear, sidebar, section bar, product grid). No new or removed blocks.
- **Backend / logic unchanged:** No API, auth, DB, or routing changes; no changes to product/cart/checkout behavior.
- **Mobile unchanged:** Only desktop /shop was tuned; breakpoints and mobile layout were not modified.
- **Color and surfaces:** Current dark palette and harmony were preserved; no new gray/washed tones.

---

## Summary

Refinements increase density and tighten spacing and typography across the /shop desktop shell, hero, sidebar, section bar, and product grid so the page feels more compact and aligned while staying on the same layout and MyShop identity.
