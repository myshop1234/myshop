"use client";

import Link from "next/link";
import { useLocale } from "../components/LocaleProvider";

/**
 * Centered empty state: "No products found", subtext, Clear filters button.
 * Premium minimal look, theme tokens only.
 */
export function EmptyState() {
  const { t } = useLocale();

  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-8 py-20 text-center shadow-sm">
      <p className="text-xl font-semibold text-[rgb(var(--text))]">
        {t("noProductsFound")}
      </p>
      <p className="mt-2 text-sm text-[rgb(var(--muted))]">
        {t("emptyStateSubtext")}
      </p>
      <Link
        href="/shop"
        className="mt-8 inline-flex rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-6 py-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--card))]"
      >
        {t("clearFilters")}
      </Link>
    </div>
  );
}
