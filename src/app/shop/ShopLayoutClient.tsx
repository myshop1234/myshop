"use client";

import { clearAuthedFetchTokenCache } from "@/lib/authed-fetch";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useLocale } from "../components/LocaleProvider";
import { ThemeToggle } from "../components/theme-toggle";
import { CartBadgeClient } from "./CartBadgeClient";
import { NotificationsBadgeClient } from "./NotificationsBadgeClient";

function IconHeart({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  );
}
function IconBell({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
  );
}
function IconEnvelope({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  );
}
function IconDocument({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  );
}
function IconUser({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  );
}
function IconLogout({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7.5 3h6a2.25 2.25 0 012.25 2.25v13.5a2.25 2.25 0 01-2.25 2.25h-6a2.25 2.25 0 01-2.25-2.25V5.25A2.25 2.25 0 017.5 3z" />
      <path d="M21 12h-7.5m3-3l-3 3m0 0l3 3" />
    </svg>
  );
}
function IconMenu({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}
function IconChevronDown({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}
function IconStore({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.301 3.301 0 003.75-3.353 3.301 3.301 0 00-3.75-3.353M21 21v-5.25a2.25 2.25 0 00-2.25-2.25h-2.25a2.25 2.25 0 00-2.25 2.25V21" />
    </svg>
  );
}
function IconOrders({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12m-2.25-1.5v-.75a.75.75 0 01.75-.75h3a.75.75 0 01.75.75v.75m-6-3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  );
}

export function ShopLayoutClient({ children }: { children: React.ReactNode }) {
  const { t, dir } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");
  const isShopHome = pathname === "/shop";

  function handleHeaderSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = headerSearch.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  async function handleLogout() {
    if (logoutLoading) return;
    setLogoutLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      clearAuthedFetchTokenCache();
      router.push("/auth");
      router.refresh();
    } finally {
      setLogoutLoading(false);
    }
  }

  return (
    <div className="font-sans flex min-h-screen flex-col bg-[rgb(var(--bg))] min-w-0 overflow-x-hidden antialiased" dir={dir}>
      {/* Dense dark marketplace header — single bar, logo | search | nav | points | icons | store/orders */}
      <header className="shop-header sticky top-0 z-30 border-b border-[rgb(var(--border))] bg-[rgb(var(--header-bg))] text-[rgb(var(--header-text))]">
        {/* Top bar: logo | search | utility + actions — single baseline, RTL-safe */}
        <div className="flex min-h-12 w-full min-w-0 flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-5 sm:py-3 md:px-6">
          <Link href="/shop" className="flex shrink-0 items-center text-lg font-bold leading-none tracking-tight text-[rgb(var(--text))] transition-opacity hover:opacity-90 sm:text-xl">
            MyShop
          </Link>
          <div className="flex min-w-0 shrink-0 items-center gap-2 sm:hidden">
            <ThemeToggle />
            <LanguageSwitcher variant="default" />
            <Link href="/shop/cart" className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/20 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--card))]" aria-label={t("cart")}>
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
              <CartBadgeClient />
            </Link>
          </div>
          {/* Mobile: full-width search bar */}
          <div className="w-full min-w-0 sm:hidden">
            <label htmlFor="header-search-mobile" className="sr-only">{t("search")}</label>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/80 px-3 shadow-inner transition-[border-color,box-shadow] focus-within:border-[rgb(var(--ring))]/60 focus-within:ring-2 focus-within:ring-[rgb(var(--ring))]/20">
              <span className="shrink-0 text-[rgb(var(--muted))]" aria-hidden>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </span>
              <input
                id="header-search-mobile"
                type="search"
                placeholder={t("searchFor")}
                className="min-w-0 flex-1 bg-transparent text-sm leading-none text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none"
              />
            </div>
          </div>
          <form onSubmit={handleHeaderSearch} className="hidden min-w-0 flex-1 sm:block sm:max-w-md md:max-w-lg lg:max-w-xl">
            <label htmlFor="header-search" className="sr-only">{t("search")}</label>
            <div className="flex h-9 items-stretch gap-0 rounded-lg border border-[rgb(var(--border))]/70 bg-[rgb(var(--bg))]/90 overflow-hidden focus-within:border-[rgb(var(--ring))]/50 focus-within:ring-1 focus-within:ring-[rgb(var(--ring))]/30">
              <span className="flex shrink-0 items-center ps-3 text-[rgb(var(--muted))]" aria-hidden>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </span>
              <input
                id="header-search"
                name="q"
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder={t("searchFor")}
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm leading-none text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none"
              />
              <button type="submit" className="shrink-0 border-s border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/90 px-3 py-2 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
                {t("searchButton")}
              </button>
            </div>
          </form>
          <div className="hidden min-w-0 shrink-0 sm:ms-auto sm:flex sm:items-center sm:gap-3">
            <div className="flex items-center gap-3 border-[rgb(var(--border))]/40 pe-3 sm:border-e md:pe-4">
              <span className="hidden text-xs leading-none text-[rgb(var(--muted))] md:inline">0 {t("points")}</span>
              <ThemeToggle />
              <LanguageSwitcher variant="default" />
            </div>
            <div className="flex items-center gap-1 ps-3 md:gap-1.5 md:ps-4">
              <Link href="/shop/cart" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset" aria-label={t("cart")}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
                <CartBadgeClient />
              </Link>
              <Link href="/notifications" className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset" aria-label="Notifications">
                <IconBell className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset" aria-label="Messages">
                <IconEnvelope className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset" aria-label="Saved">
                <IconDocument className="h-4 w-4" />
              </Link>
              <Link href="/auth" className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset" aria-label="Profile">
                <IconUser className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutLoading}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset disabled:opacity-60"
                aria-label={t("signOut")}
              >
                <IconLogout className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        {/* Secondary nav — same baseline, RTL-safe spacing */}
        <div className="flex min-h-9 min-w-0 flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/80 px-4 py-2 md:px-6">
          <nav className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-2" aria-label="Shop navigation">
            <button type="button" className="flex h-8 items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              <IconMenu className="h-3.5 w-3.5 shrink-0 text-[rgb(var(--muted))]" />
              {t("categories")}
              <IconChevronDown className="h-2.5 w-2.5 shrink-0 text-[rgb(var(--muted))]" />
            </button>
            <Link href="/shop" className={`flex h-8 items-center rounded-md px-2.5 py-1.5 text-sm leading-none hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset ${isShopHome ? "bg-[rgb(var(--border))]/10 font-semibold text-[rgb(var(--text))]" : "font-normal text-[rgb(var(--text))]"}`} aria-current={isShopHome ? "page" : undefined}>
              {t("allProducts")}
            </Link>
            <Link href="/apply-merchant" className="flex h-8 items-center rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              {t("sellOnShop")}
            </Link>
            <Link href="/shop" className="flex h-8 items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              {t("support")}
              <IconChevronDown className="h-2.5 w-2.5 shrink-0 text-[rgb(var(--muted))]" />
            </Link>
            <Link href="/shop" className="flex h-8 items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              {t("others")}
              <IconChevronDown className="h-2.5 w-2.5 shrink-0 text-[rgb(var(--muted))]" />
            </Link>
          </nav>
          <div className="flex items-center gap-x-1 sm:gap-x-2">
            <Link href="/shop" className="flex h-8 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                <IconStore className="h-3.5 w-3.5" />
              </span>
              {t("store")}
            </Link>
            <Link href="/orders" className="flex h-8 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-normal leading-none text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-inset">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                <IconOrders className="h-3.5 w-3.5" />
              </span>
              {t("myOrders")}
            </Link>
          </div>
        </div>
      </header>
      <main className="relative z-10 w-full min-w-0 flex-1 px-4 pt-3 pb-6 sm:px-5 sm:pt-4 md:px-6 md:pt-4 md:pb-8">{children}</main>
      <footer className="border-t border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] text-[rgb(var(--text))]">
        <div className="w-full px-4 py-8 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xl font-bold">MyShop</p>
              <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("shopSubtitle")}</p>
            </div>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <Link href="/shop" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">{t("home")}</Link>
              <Link href="/shop?category=MOBILE" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">{t("mobiles")}</Link>
              <Link href="/shop?category=ACCESSORY" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">{t("accessories")}</Link>
              <Link href="/shop/cart" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">{t("cart")}</Link>
            </nav>
          </div>
          <div className="mt-6 border-t border-[rgb(var(--border))] pt-6 text-center text-sm text-[rgb(var(--muted))]">
            © {new Date().getFullYear()} MyShop. {t("rightsReserved")}
          </div>
        </div>
      </footer>
    </div>
  );
}
