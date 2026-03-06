"use client";

import Link from "next/link";
import { useLocale } from "../components/LocaleProvider";

export function EmptyProductsState() {
  const { t } = useLocale();

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] px-6 py-16 text-center shadow-sm">
      <p className="text-lg font-medium text-[rgb(var(--text))]">
        {t("noProductsFound")}
      </p>
      <p className="mt-2 text-sm text-[rgb(var(--muted))]">
        {t("noProducts")}
      </p>
      <Link
        href="/shop"
        className="mt-6 inline-flex items-center rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
      >
        {t("clearFilters")}
      </Link>
    </div>
  );
}
