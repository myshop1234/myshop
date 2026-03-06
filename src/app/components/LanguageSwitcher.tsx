"use client";

import { useLocale } from "./LocaleProvider";

type LanguageSwitcherProps = {
  variant?: "default" | "inverted";
  className?: string;
};

export function LanguageSwitcher({ variant = "default", className = "" }: LanguageSwitcherProps) {
  const { locale, setLocale } = useLocale();
  const isAr = locale === "ar";

  const containerClass =
    variant === "inverted"
      ? "border-[rgb(var(--bg))]/40 bg-[rgb(var(--bg))]/15"
      : "border-[rgb(var(--border))] bg-[rgb(var(--card))]";

  const selectedClass =
    variant === "inverted"
      ? "bg-[rgb(var(--bg))] text-[rgb(var(--primary))] shadow-sm"
      : "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]";

  const unselectedClass =
    variant === "inverted"
      ? "text-[rgb(var(--bg))] hover:bg-[rgb(var(--bg))]/25"
      : "text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/50 hover:text-[rgb(var(--text))]";

  return (
    <div
      className={`flex rounded-lg border p-0.5 ${containerClass} ${className}`}
    >
      <button
        type="button"
        onClick={() => setLocale("ar")}
        aria-label="العربية"
        className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${isAr ? selectedClass : unselectedClass}`}
      >
        عربي
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-label="English"
        className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${!isAr ? selectedClass : unselectedClass}`}
      >
        EN
      </button>
    </div>
  );
}
