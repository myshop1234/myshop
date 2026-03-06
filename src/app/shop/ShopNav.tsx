"use client";

import Link from "next/link";
import { useLocale } from "../components/LocaleProvider";
import { CartBadgeClient } from "./CartBadgeClient";

export function ShopNav() {
  const { t } = useLocale();

  return (
    <nav className="flex flex-wrap items-center gap-3 sm:gap-5">
      <Link
        href="/shop"
        className="rounded-lg px-3 py-2 text-sm font-medium text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--border))]/50 hover:text-[rgb(var(--text))]"
      >
        {t("home")}
      </Link>
      <Link
        href="/shop?category=MOBILE"
        className="rounded-lg px-3 py-2 text-sm font-medium text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--border))]/50 hover:text-[rgb(var(--text))]"
      >
        {t("mobiles")}
      </Link>
      <Link
        href="/shop?category=ACCESSORY"
        className="rounded-lg px-3 py-2 text-sm font-medium text-[rgb(var(--muted))] transition hover:bg-[rgb(var(--border))]/50 hover:text-[rgb(var(--text))]"
      >
        {t("accessories")}
      </Link>
      <Link
        href="/shop/cart"
        className="relative inline-flex items-center gap-2 rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-bold text-[rgb(var(--bg))] shadow-sm transition hover:opacity-90"
      >
        {t("cart")}
        <CartBadgeClient />
      </Link>
    </nav>
  );
}
