"use client";

import { useLocale } from "../components/LocaleProvider";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
};

/**
 * Simple pagination bar: Previous, page numbers, Next.
 * UI only (no routing). Theme tokens. Center aligned.
 */
export function Pagination({ currentPage, totalPages }: PaginationProps) {
  const { t } = useLocale();

  if (totalPages <= 0) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const prevDisabled = currentPage <= 1;
  const nextDisabled = currentPage >= totalPages;

  return (
    <nav
      className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-[rgb(var(--border))]/60 pt-8"
      aria-label="Pagination"
    >
      <button
        type="button"
        disabled={prevDisabled}
        className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/30 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
        aria-label={t("paginationPrev")}
      >
        {t("paginationPrev")}
      </button>
      <div className="flex items-center gap-1">
        {pages.map((page) => (
          <button
            key={page}
            type="button"
            className={`min-w-[2.25rem] rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] ${
              page === currentPage
                ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
                : "border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/30"
            }`}
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={nextDisabled}
        className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/30 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
        aria-label={t("paginationNext")}
      >
        {t("paginationNext")}
      </button>
    </nav>
  );
}
