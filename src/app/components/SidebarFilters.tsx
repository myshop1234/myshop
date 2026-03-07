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
    <div className={`border-b border-[rgb(var(--border))]/40 last:border-b-0 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center justify-between rounded px-1.5 py-1.5 text-left text-[0.6875rem] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset ${
          isOpen
            ? "bg-[rgb(var(--border))]/15 text-[rgb(var(--text))]"
            : "text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/8"
        }`}
        aria-expanded={isOpen}
        aria-label={label}
      >
        <span>{label}</span>
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/30 text-[rgb(var(--muted))] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          aria-hidden
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="3 5 7 9 11 5" />
          </svg>
        </span>
      </button>
      {isOpen && children != null && (
        <div className="border-t border-[rgb(var(--border))]/25 bg-[rgb(var(--bg))]/20 px-2.5 pb-2.5 pt-1.5 text-sm text-[rgb(var(--muted))]">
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
    <div className="space-y-3">
        {/* Vendors section block */}
        <section className="rounded border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-1.5">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-1.5 rounded px-1.5 py-1.5 text-left text-[0.8125rem] font-semibold text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/10 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset md:text-sm"
            aria-label={t("vendors")}
          >
            <span>{t("vendors")}</span>
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/80 text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/15">
              <svg width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="7" y1="2" x2="7" y2="12" />
                <line x1="2" y1="7" x2="12" y2="7" />
              </svg>
            </span>
          </button>
        </section>

        {/* Categories section block */}
        <section className="rounded border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-1.5">
          <h3 className="mb-1 px-0.5 text-[9px] font-semibold uppercase tracking-wider text-[rgb(var(--muted))]">
            {t("categories")}
          </h3>
          <ul className="space-y-0">
            <li>
              <a
                href="/shop"
                className="flex items-center justify-between rounded px-1.5 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset sm:text-sm"
              >
                {t("all")}
                <span className="min-w-[1.25rem] rounded bg-[rgb(var(--border))]/40 px-1 py-0.5 text-center text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
            <li>
              <a
                href="/shop?category=MOBILE"
                className="flex items-center justify-between rounded px-1.5 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset sm:text-sm"
              >
                {t("mobiles")}
                <span className="min-w-[1.25rem] rounded bg-[rgb(var(--border))]/40 px-1 py-0.5 text-center text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
            <li>
              <a
                href="/shop?category=ACCESSORY"
                className="flex items-center justify-between rounded px-1.5 py-1 text-[0.75rem] font-normal text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset sm:text-sm"
              >
                {t("accessories")}
                <span className="min-w-[1.25rem] rounded bg-[rgb(var(--border))]/40 px-1 py-0.5 text-center text-[0.6875rem] font-normal text-[rgb(var(--muted))]">
                  —
                </span>
              </a>
            </li>
          </ul>
        </section>

        {/* Filter groups: collapsible */}
        <section className="rounded border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-1.5">
          <h3 className="mb-0.5 px-0.5 text-[9px] font-semibold uppercase tracking-wider text-[rgb(var(--muted))]">
            {t("filters")}
          </h3>
          <div className="space-y-0">
            <FilterRow
              label={t("price")}
              isOpen={expandedFilter === "price"}
              onClick={() => toggleFilter("price")}
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
            <FilterRow
              label={t("shipping")}
              isOpen={expandedFilter === "shipping"}
              onClick={() => toggleFilter("shipping")}
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
            <FilterRow
              label={t("minimumRating")}
              isOpen={expandedFilter === "minimumRating"}
              onClick={() => toggleFilter("minimumRating")}
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
            <FilterRow
              label={t("productType")}
              isOpen={expandedFilter === "productType"}
              onClick={() => toggleFilter("productType")}
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
            <FilterRow
              label={t("escrowType")}
              isOpen={expandedFilter === "escrowType"}
              onClick={() => toggleFilter("escrowType")}
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
            <FilterRow
              label={t("stock")}
              isOpen={expandedFilter === "stock"}
              onClick={() => toggleFilter("stock")}
              className="border-b-0"
            >
              <p className="rounded bg-[rgb(var(--card))]/60 px-2.5 py-1.5 text-[rgb(var(--muted))]">—</p>
            </FilterRow>
          </div>
        </section>

        {/* Apply row */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleApply}
            className="w-full rounded border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-2.5 py-1.5 text-[0.8125rem] font-semibold text-[rgb(var(--text))] transition-colors hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
            aria-label={t("applyFilters")}
          >
            {t("applyFilters")}
          </button>
        </div>
      </div>
  );

  if (inDrawer) {
    return <div className="rounded-none border-0 bg-transparent p-0 shadow-none">{content}</div>;
  }

  return (
    <aside
      className="w-full shrink-0 rounded-lg border-0 bg-transparent p-0 shadow-none md:sticky md:top-20"
      aria-label={t("filters")}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5 border-b border-[rgb(var(--border))]/40 pb-1.5">
        <h2 className="text-[0.8125rem] font-semibold tracking-tight text-[rgb(var(--text))] md:text-sm">
          {t("filters")}
        </h2>
        <Link
          href="/shop"
          className="shrink-0 rounded border border-[rgb(var(--border))]/60 bg-transparent px-1.5 py-0.5 text-[0.6875rem] font-medium text-[rgb(var(--muted))] transition-colors hover:bg-[rgb(var(--border))]/20 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset"
        >
          {t("clear")}
        </Link>
      </div>
      {content}
    </aside>
  );
}
