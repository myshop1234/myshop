"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale } from "./LocaleProvider";

export type SidebarFilterKey =
  | "price"
  | "shipping"
  | "minimumRating"
  | "productType"
  | "escrowType"
  | "stock"
  | "vendors";

/** Filter state for Apply — extend when you add real options per filter */
export type SidebarFilterState = Record<SidebarFilterKey, unknown>;

const FILTER_KEYS: SidebarFilterKey[] = [
  "price",
  "shipping",
  "minimumRating",
  "productType",
  "escrowType",
  "stock",
  "vendors",
];

function FilterRow({
  label,
  isOpen,
  onClick,
  className = "",
  children,
}: {
  label: string;
  isOpen: boolean;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`border-b border-[rgb(var(--border))]/80 last:border-b-0 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center justify-between py-2.5 text-left text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--bg))]/50 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset rounded-md"
        aria-expanded={isOpen}
        aria-label={label}
      >
        <span>{label}</span>
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[rgb(var(--border))] text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--bg))]/80 ${isOpen ? "rotate-45" : ""}`}
          aria-hidden
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="7" y1="2" x2="7" y2="12" />
            <line x1="2" y1="7" x2="12" y2="7" />
          </svg>
        </span>
      </button>
      {isOpen && children != null && (
        <div className="pb-2.5 pl-0 pr-0 pt-0 text-sm text-[rgb(var(--muted))]">
          {children}
        </div>
      )}
    </div>
  );
}

type SidebarFiltersProps = {
  /** When true, used inside FiltersDrawer: no outer card/heading, just content */
  inDrawer?: boolean;
  /** Called when Apply Filters is clicked with current filter state */
  onApplyFilters?: (filters: SidebarFilterState) => void;
  /** Called after apply when inside drawer (e.g. close drawer) */
  onCloseDrawer?: () => void;
};

export function SidebarFilters({ inDrawer, onApplyFilters, onCloseDrawer }: SidebarFiltersProps = {}) {
  const { t } = useLocale();
  const [expandedFilter, setExpandedFilter] = useState<SidebarFilterKey | null>(null);

  const toggleFilter = (key: SidebarFilterKey) => {
    setExpandedFilter((prev) => (prev === key ? null : key));
  };

  const getCurrentFilters = (): SidebarFilterState => {
    const state = {} as SidebarFilterState;
    for (const k of FILTER_KEYS) state[k] = undefined;
    return state;
  };

  const handleApply = () => {
    const filters = getCurrentFilters();
    onApplyFilters?.(filters);
    onCloseDrawer?.();
  };

  const content = (
    <div className="space-y-5">
        {/* Vendor = البائعون — الزر المطلوب فقط (نص + أيقونة +) */}
        <section className="pt-0">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-md py-2 text-left focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
            aria-label={t("vendors")}
          >
            <span className="text-base font-medium text-[rgb(var(--text))]">
              {t("vendors")}
            </span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[rgb(var(--border))] text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--bg))]/80">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="7" y1="2" x2="7" y2="12" />
                <line x1="2" y1="7" x2="12" y2="7" />
              </svg>
            </span>
          </button>
        </section>

        {/* Categories */}
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted))]">
            {t("categories")}
          </h3>
          <ul className="space-y-0.5">
            <li>
              <a
                href="/shop"
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--bg))]/80 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
              >
                {t("all")}
                <span className="rounded-full bg-[rgb(var(--border))] px-2 py-0.5 text-xs font-medium text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
            <li>
              <a
                href="/shop?category=MOBILE"
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--bg))]/80 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
              >
                {t("mobiles")}
                <span className="rounded-full bg-[rgb(var(--border))] px-2 py-0.5 text-xs font-medium text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
            <li>
              <a
                href="/shop?category=ACCESSORY"
                className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--bg))]/80 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
              >
                {t("accessories")}
                <span className="rounded-full bg-[rgb(var(--border))] px-2 py-0.5 text-xs font-medium text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
          </ul>
        </section>

        {/* Filter rows: click to expand, placeholder content for each */}
        <div className="border-t border-[rgb(var(--border))]/80 pt-1">
          <FilterRow
            label={t("price")}
            isOpen={expandedFilter === "price"}
            onClick={() => toggleFilter("price")}
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
          <FilterRow
            label={t("shipping")}
            isOpen={expandedFilter === "shipping"}
            onClick={() => toggleFilter("shipping")}
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
          <FilterRow
            label={t("minimumRating")}
            isOpen={expandedFilter === "minimumRating"}
            onClick={() => toggleFilter("minimumRating")}
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
          <FilterRow
            label={t("productType")}
            isOpen={expandedFilter === "productType"}
            onClick={() => toggleFilter("productType")}
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
          <FilterRow
            label={t("escrowType")}
            isOpen={expandedFilter === "escrowType"}
            onClick={() => toggleFilter("escrowType")}
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
          <FilterRow
            label={t("stock")}
            isOpen={expandedFilter === "stock"}
            onClick={() => toggleFilter("stock")}
            className="border-b-0"
          >
            <p className="rounded-md bg-[rgb(var(--bg))]/60 px-3 py-2 text-[rgb(var(--muted))]">—</p>
          </FilterRow>
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="w-full rounded-md bg-[rgb(var(--primary))] px-3 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--card))]"
          aria-label={t("applyFilters")}
        >
          {t("applyFilters")}
        </button>
      </div>
  );

  if (inDrawer) {
    return <div className="rounded-none border-0 bg-transparent p-0 shadow-none">{content}</div>;
  }

  return (
    <aside
      className="w-full shrink-0 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 shadow-sm md:sticky md:top-14"
      aria-label={t("filters")}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-[rgb(var(--text))]">
          {t("filters")}
        </h2>
        <Link
          href="/shop"
          className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-[rgb(var(--muted))] transition hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--card))]"
        >
          {t("clear")}
        </Link>
      </div>
      {content}
    </aside>
  );
}
