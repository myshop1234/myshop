"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiltersDrawer } from "../components/FiltersDrawer";
import { useLocale } from "../components/LocaleProvider";
import { SidebarFilters } from "../components/SidebarFilters";
import type { SidebarFilterState, StoreOption } from "../components/SidebarFilters";

export type SortOption = "featured" | "new" | "price_asc" | "price_desc" | "rating_desc";

type ShopMarketplaceLayoutProps = {
  titleKey: "allProducts" | "mobiles" | "accessories";
  resultsCount: number;
  currentSort?: SortOption;
  currentQ?: string;
  inStock?: boolean;
  verified?: boolean;
  stores?: StoreOption[];
  initialFilters?: Partial<SidebarFilterState>;
  children: React.ReactNode;
};

function categoryFromTitleKey(titleKey: string): string | undefined {
  if (titleKey === "mobiles") return "MOBILE";
  if (titleKey === "accessories") return "ACCESSORY";
  return undefined;
}

const SORT_OPTIONS: { value: SortOption; labelKey: "sortFeatured" | "sortNew" | "sortPriceAsc" | "sortPriceDesc" | "sortRatingDesc" }[] = [
  { value: "featured", labelKey: "sortFeatured" },
  { value: "new", labelKey: "sortNew" },
  { value: "price_asc", labelKey: "sortPriceAsc" },
  { value: "price_desc", labelKey: "sortPriceDesc" },
  { value: "rating_desc", labelKey: "sortRatingDesc" },
];

/** Default filter state for hero Apply (current URL params; sidebar state not applied here) */
const DEFAULT_FILTER_STATE: SidebarFilterState = {
  price: undefined,
  shipping: undefined,
  minimumRating: undefined,
  productType: undefined,
  stock: undefined,
  vendors: undefined,
};

export function ShopMarketplaceLayout({
  titleKey,
  resultsCount,
  currentSort = "featured",
  currentQ = "",
  inStock = false,
  verified = false,
  stores = [],
  initialFilters = {},
  children,
}: ShopMarketplaceLayoutProps) {
  const { t } = useLocale();
  const router = useRouter();
  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(currentQ);

  useEffect(() => {
    setSearchDraft(currentQ);
  }, [currentQ]);

  const buildShopUrl = (overrides: {
    category?: string;
    sort?: SortOption;
    q?: string;
    inStock?: boolean;
    verified?: boolean;
    priceMin?: number;
    priceMax?: number;
    minRating?: number;
    productType?: string;
    shippingGovernorate?: string;
    shippingDistrict?: string;
    shippingAddress?: string;
    shippingLat?: number;
    shippingLng?: number;
  } = {}) => {
    const category = overrides.category ?? categoryFromTitleKey(titleKey);
    const sort = overrides.sort ?? currentSort;
    const q = overrides.q ?? currentQ;
    const inStockVal = overrides.inStock ?? inStock;
    const verifiedVal = overrides.verified ?? verified;
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (sort && sort !== "featured") params.set("sort", sort);
    if (q.trim()) params.set("q", q.trim());
    if (inStockVal) params.set("in_stock", "1");
    if (verifiedVal) params.set("verified", "1");
    if (overrides.priceMin != null && Number.isFinite(overrides.priceMin)) params.set("price_min", String(overrides.priceMin));
    if (overrides.priceMax != null && Number.isFinite(overrides.priceMax)) params.set("price_max", String(overrides.priceMax));
    if (overrides.minRating != null && overrides.minRating >= 1 && overrides.minRating <= 5) params.set("min_rating", String(overrides.minRating));
    if (overrides.productType === "physical" || overrides.productType === "digital") params.set("product_type", overrides.productType);
    if (overrides.shippingGovernorate) params.set("shipping_governorate", overrides.shippingGovernorate);
    if (overrides.shippingDistrict) params.set("shipping_district", overrides.shippingDistrict);
    if (overrides.shippingAddress?.trim()) params.set("shipping_address", overrides.shippingAddress.trim());
    if (overrides.shippingLat != null && Number.isFinite(overrides.shippingLat)) params.set("shipping_lat", String(overrides.shippingLat));
    if (overrides.shippingLng != null && Number.isFinite(overrides.shippingLng)) params.set("shipping_lng", String(overrides.shippingLng));
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  };

  const applySearch = () => {
    router.push(buildShopUrl({ q: searchDraft.trim() }));
  };

  const handleApplyFilters = (filters: SidebarFilterState) => {
    const url = buildShopUrl({
      inStock: filters.stock ?? inStock,
      priceMin: filters.price?.min,
      priceMax: filters.price?.max,
      minRating: filters.minimumRating,
      productType: filters.productType,
      shippingGovernorate: filters.shipping?.governorateId,
      shippingDistrict: filters.shipping?.districtId,
      shippingAddress: filters.shipping?.addressDescription,
      shippingLat: filters.shipping?.lat,
      shippingLng: filters.shipping?.lng,
    });
    if (typeof window !== "undefined" && filters.shipping) {
      try {
        sessionStorage.setItem(
          "myshop-shipping",
          JSON.stringify({
            address: filters.shipping.addressDescription ?? null,
            lat: filters.shipping.lat ?? null,
            lng: filters.shipping.lng ?? null,
          })
        );
      } catch {
        // ignore
      }
    }
    router.push(url);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as SortOption;
    router.push(buildShopUrl({ sort: value }));
  };

  const toggleInStock = () => {
    router.push(buildShopUrl({ inStock: !inStock }));
  };

  const toggleVerified = () => {
    router.push(buildShopUrl({ verified: !verified }));
  };

  return (
    <div className="w-full">
      {/* Mobile: filters in drawer (visible on <md only) */}
      <FiltersDrawer
        open={filtersDrawerOpen}
        onClose={() => setFiltersDrawerOpen(false)}
        title={t("filters")}
      >
        <SidebarFilters
          inDrawer
          stores={stores}
          initialFilters={initialFilters}
          onApplyFilters={handleApplyFilters}
          onCloseDrawer={() => setFiltersDrawerOpen(false)}
        />
      </FiltersDrawer>

      {/* Centered container: slightly wider than 7xl for body area */}
      <div className="mx-auto w-full max-w-[84rem] text-[rgb(var(--text))]">
        {/* Hero: large title + sort/Apply/Clear */}
        <section aria-label={t(titleKey)} className="sticky top-[3.5rem] z-20 -mx-4 border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-4 py-3 shadow-[0_1px_0_0_rgb(var(--border))] sm:mx-0 sm:px-0 md:py-4 lg:py-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="font-sans text-[1.25rem] font-semibold tracking-tight text-[rgb(var(--text))] sm:text-2xl md:text-3xl lg:text-4xl">
              {t(titleKey)}
            </h1>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFiltersDrawerOpen(true)}
                className="flex min-h-7 items-center gap-1 rounded border border-[rgb(var(--border))]/55 bg-[rgb(var(--card))]/90 px-2 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] md:hidden sm:text-sm"
                aria-label={t("openFilters")}
              >
                <svg className="h-4 w-4 text-[rgb(var(--muted))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                {t("filters")}
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[rgb(var(--border))]/55 bg-[rgb(var(--card))]/90 px-2 py-1 text-[0.75rem] font-normal text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))] focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] focus-within:ring-offset-2 focus-within:ring-offset-[rgb(var(--bg))] sm:text-sm">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={toggleInStock}
                  className="h-3 w-3 rounded border-[rgb(var(--border))] text-[rgb(var(--primary))] focus:ring-[rgb(var(--ring))]"
                />
                <span>{t("inStockLabel")}</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[rgb(var(--border))]/55 bg-[rgb(var(--card))]/90 px-2 py-1 text-[0.75rem] font-normal text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))] focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] focus-within:ring-offset-2 focus-within:ring-offset-[rgb(var(--bg))] sm:text-sm">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={toggleVerified}
                  className="h-3 w-3 rounded border-[rgb(var(--border))] text-[rgb(var(--primary))] focus:ring-[rgb(var(--ring))]"
                />
                <span>{t("verifiedLabel")}</span>
              </label>
              <select
                aria-label={t("sort")}
                value={currentSort}
                onChange={handleSortChange}
                className="min-h-7 rounded border border-[rgb(var(--border))]/55 bg-[rgb(var(--card))]/90 px-2 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:text-sm"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleApplyFilters(DEFAULT_FILTER_STATE)}
                className="min-h-7 rounded border border-[rgb(var(--border))]/55 bg-[rgb(var(--card))]/90 px-2.5 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] shadow-none hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:text-sm"
              >
                {t("apply")}
              </button>
              <Link
                href={buildShopUrl({ q: "", inStock: false, verified: false })}
                className="inline-flex min-h-7 items-center rounded border border-[rgb(var(--border))]/55 bg-transparent px-2.5 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/10 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:text-sm"
              >
                {t("clear")}
              </Link>
              <span className="rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/80 px-2 py-0.5 text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
                {t("resultsCount", resultsCount)}
              </span>
            </div>
          </div>
        </section>

        {/* شريط البحث منفصل عن الشريط الجانبي — نفس الحجم */}
        <div className="w-full pt-2 md:pt-3">
          <label htmlFor="shop-search" className="sr-only">{t("search")}</label>
          <input
            id="shop-search"
            type="search"
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            onBlur={applySearch}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applySearch();
              }
            }}
            placeholder={t("searchProductsPlaceholder")}
            className="h-9 w-full max-w-[200px] rounded-md border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-3 py-2 text-[0.8125rem] font-normal text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-1 focus:ring-[rgb(var(--ring))] md:text-sm"
          />
        </div>

        {/* Sidebar | product grid */}
        <div className="flex w-full flex-col gap-2 pt-2 md:flex-row md:gap-0 md:pt-3">
          <aside className="hidden w-[200px] shrink-0 border-r border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-2.5 py-3 md:block">
            <SidebarFilters stores={stores} initialFilters={initialFilters} onApplyFilters={handleApplyFilters} />
          </aside>
          {/* Products section: مرفوع لأعلى — الشريط الجانبي دون تغيير */}
          <div className="min-w-0 flex-1 bg-[rgb(var(--bg))] -mt-4 pt-0 pb-3 md:-mt-6 md:pb-4 md:ps-5">
            <div className="mb-4 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card-elevated))] px-3 py-1.5 md:px-4 md:py-2">
              <span className="block text-center text-[0.75rem] font-bold text-[rgb(var(--text))] md:text-sm">
                {t(titleKey)}
              </span>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
