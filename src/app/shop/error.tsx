"use client";

import { useLocale } from "@/app/components/LocaleProvider";
import { useEffect } from "react";

export default function ShopError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLocale();

  useEffect(() => {
    // Log for debugging; do not change API or app logic
    console.error("Shop error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-8 py-12 text-center">
      <p className="text-lg font-semibold text-[rgb(var(--text))]">
        {t("somethingWentWrong")}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--primary))] px-6 py-3 text-sm font-medium text-[rgb(var(--bg))] transition-all duration-200 hover:opacity-90 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
      >
        {t("retry")}
      </button>
    </div>
  );
}
