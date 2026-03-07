"use client";

import Link from "next/link";
import { useLocale } from "../components/LocaleProvider";

/**
 * Centered empty state: "No products found", subtitle suggesting to change filters,
 * and Clear filters action. Matches dark marketplace style.
 */
export function EmptyState() {
  const { t } = useLocale();

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-8 py-16 text-center shadow-sm">
      <h2 className="text-xl font-semibold tracking-tight text-[rgb(var(--text))]">
        {t("noProductsFound")}
      </h2>
      <p className="mt-2 text-sm text-[rgb(var(--muted))]">
        {t("emptyStateSubtext")}
      </p>
      <Link
        href="/shop"
        className="mt-8 inline-flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-3 text-sm font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
      >
        {t("clearFilters")}
      </Link>
    </div>
  );
}
