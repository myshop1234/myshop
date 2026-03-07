"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiltersDrawer } from "../components/FiltersDrawer";
import { useLocale } from "../components/LocaleProvider";
import { SidebarFilters } from "../components/SidebarFilters";
import type { SidebarFilterState } from "../components/SidebarFilters";

export type SortOption = "featured" | "new" | "price_asc" | "price_desc" | "rating_desc";

type ShopMarketplaceLayoutProps = {
  titleKey: "allProducts" | "mobiles" | "accessories";
  resultsCount: number;
  currentSort?: SortOption;
  currentQ?: string;
  inStock?: boolean;
  verified?: boolean;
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

export function ShopMarketplaceLayout({
  titleKey,
  resultsCount,
  currentSort = "featured",
  currentQ = "",
  inStock = false,
  verified = false,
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
    const qs = params.toString();
    return qs ? `/shop?${qs}` : "/shop";
  };

  const applySearch = () => {
    router.push(buildShopUrl({ q: searchDraft.trim() }));
  };

  const handleApplyFilters = (filters: SidebarFilterState) => {
    router.push(buildShopUrl());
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
          onApplyFilters={handleApplyFilters}
          onCloseDrawer={() => setFiltersDrawerOpen(false)}
        />
      </FiltersDrawer>

      {/* Centered container: max-w-7xl for consistent marketplace width */}
      <div className="mx-auto w-full max-w-7xl text-[rgb(var(--text))]">
        {/* Sticky tools bar */}
        <div className="sticky top-14 z-20 -mx-4 border-b border-[rgb(var(--border))]/50 bg-[rgb(var(--bg))] px-4 py-5 shadow-[0_1px_0_0_rgb(var(--border))] sm:mx-0 sm:px-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-3xl">
              {t(titleKey)}
            </h1>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersDrawerOpen(true)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-3.5 text-sm font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] md:hidden"
                aria-label={t("openFilters")}
              >
                <svg className="h-4 w-4 text-[rgb(var(--muted))]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                {t("filters")}
              </button>
              <select
                aria-label={t("sort")}
                value={currentSort}
                onChange={handleSortChange}
                className="min-h-[44px] rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-3.5 py-2 text-base font-medium text-[rgb(var(--text))] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:text-sm"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))}
              </select>
              <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-all duration-200 focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] focus-within:ring-offset-2 focus-within:ring-offset-[rgb(var(--bg))] ${inStock ? "border-[rgb(var(--primary))]/60 bg-[rgb(var(--primary))]/10 text-[rgb(var(--text))]" : "border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15"}`}>
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={toggleInStock}
                  className="h-5 w-5 rounded border-[rgb(var(--border))] text-[rgb(var(--primary))] focus:ring-[rgb(var(--ring))]"
                  aria-label="In stock only"
                />
                <span>In stock</span>
              </label>
              <label className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-all duration-200 focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] focus-within:ring-offset-2 focus-within:ring-offset-[rgb(var(--bg))] ${verified ? "border-[rgb(var(--primary))]/60 bg-[rgb(var(--primary))]/10 text-[rgb(var(--text))]" : "border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15"}`}>
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={toggleVerified}
                  className="h-5 w-5 rounded border-[rgb(var(--border))] text-[rgb(var(--primary))] focus:ring-[rgb(var(--ring))]"
                  aria-label="Verified stores only"
                />
                <span>Verified</span>
              </label>
              <Link
                href={buildShopUrl({ q: "", inStock: false, verified: false })}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[rgb(var(--border))]/60 bg-transparent px-3.5 text-sm font-medium text-[rgb(var(--muted))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                {t("clear")}
              </Link>
              <span className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/80 px-3 py-1.5 text-xs font-medium text-[rgb(var(--muted))]">
                {t("resultsCount", resultsCount)}
              </span>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <label htmlFor="shop-search" className="sr-only">
              {t("search")}
            </label>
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
              className="min-w-0 flex-1 rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-3.5 py-3 text-base text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:py-2.5 sm:text-sm"
            />
          </div>
        </div>

        {/* Section title — more space below bar */}
        <h2 className="mt-8 mb-2 text-sm font-medium text-[rgb(var(--muted))]">
          {t(titleKey)}
        </h2>

        {/* Sidebar | product grid — increased gap and vertical rhythm */}
        <div className="flex w-full flex-col gap-6 pt-2 md:flex-row md:gap-12 md:pt-4">
          <div className="hidden w-[260px] shrink-0 md:block">
            <SidebarFilters onApplyFilters={handleApplyFilters} />
          </div>
          <div className="min-w-0 flex-1 space-y-8 py-2 md:py-0">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
