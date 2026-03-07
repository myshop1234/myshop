"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "./components/LocaleProvider";
import { ProductCard } from "./shop/ProductCard";
import type { FeaturedProduct } from "@/lib/featured-products";

function IconSearch({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  );
}

function IconShield({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

function IconBolt({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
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

function IconCheckCircle({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

type HomePageViewProps = {
  featuredProducts: FeaturedProduct[];
};

export function HomePageView({ featuredProducts }: HomePageViewProps) {
  const { t } = useLocale();
  const router = useRouter();

  function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const q = (form.elements.namedItem("q") as HTMLInputElement)?.value?.trim();
    if (q) router.push(`/shop?q=${encodeURIComponent(q)}`);
    else router.push("/shop");
  }

  return (
    <div className="flex min-h-screen flex-col bg-[rgb(var(--bg))] text-[rgb(var(--text))] min-w-0 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/95 shadow-sm backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
          <Link
            href="/"
            className="shrink-0 text-xl font-bold tracking-tight text-[rgb(var(--text))] transition-opacity duration-200 hover:opacity-90 sm:text-2xl"
          >
            MyShop
          </Link>
          <nav className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/shop"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[rgb(var(--bg))] shadow-sm transition-all duration-200 hover:opacity-90 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:min-w-0"
            >
              {t("shopNow")}
            </Link>
            <Link
              href="/apply-merchant"
              className="min-h-[44px] inline-flex items-center rounded-xl border border-[rgb(var(--border))]/80 bg-transparent px-3 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:px-4 sm:min-w-0"
            >
              {t("becomeSeller")}
            </Link>
            <Link
              href="/shop/cart"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
              aria-label={t("cart")}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero */}
        <section className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--card))]/30 px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-4xl md:text-5xl">
              {t("heroHeadline")}
            </h1>
            <p className="mt-4 text-lg text-[rgb(var(--muted))] sm:text-xl">
              {t("heroSubheadline")}
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
              <Link
                href="/shop"
                className="min-h-[48px] w-full inline-flex items-center justify-center rounded-xl bg-[rgb(var(--primary))] px-8 py-4 text-base font-semibold text-[rgb(var(--bg))] shadow-md transition-all duration-200 hover:opacity-90 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:w-auto"
              >
                {t("shopNow")}
              </Link>
              <Link
                href="/apply-merchant"
                className="min-h-[48px] w-full inline-flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-8 py-4 text-base font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:w-auto"
              >
                {t("becomeSeller")}
              </Link>
            </div>
          </div>
        </section>

        {/* Search / quick access */}
        <section className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))] px-4 py-8 sm:px-6">
          <div className="mx-auto max-w-2xl">
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:gap-2">
              <label htmlFor="home-search" className="sr-only">
                {t("search")}
              </label>
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] shadow-inner transition-all duration-200 focus-within:border-[rgb(var(--ring))]/60 focus-within:ring-2 focus-within:ring-[rgb(var(--ring))]/20">
                <span className="pl-4 text-[rgb(var(--muted))]" aria-hidden>
                  <IconSearch className="h-5 w-5 shrink-0" />
                </span>
                <input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder={t("searchProductsPlaceholder")}
                  className="min-w-0 flex-1 bg-transparent py-3 pr-4 text-base text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[48px] w-full shrink-0 rounded-xl bg-[rgb(var(--primary))] px-5 py-3 text-sm font-semibold text-[rgb(var(--bg))] transition-all duration-200 hover:opacity-90 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:w-auto"
              >
                {t("searchButton")}
              </button>
            </form>
          </div>
        </section>

        {/* Featured categories */}
        <section className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))] px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-7xl">
            <h2 className="mb-6 text-center text-lg font-semibold tracking-tight text-[rgb(var(--text))] sm:text-left">
              {t("featuredCategories")}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Link
                href="/shop"
                className="flex flex-col items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-8 text-center shadow-sm transition-all duration-200 hover:border-[rgb(var(--border))] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                <span className="text-4xl text-[rgb(var(--muted))]/70">📦</span>
                <span className="mt-3 font-semibold text-[rgb(var(--text))]">{t("allProducts")}</span>
              </Link>
              <Link
                href="/shop?category=MOBILE"
                className="flex flex-col items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-8 text-center shadow-sm transition-all duration-200 hover:border-[rgb(var(--border))] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                <span className="text-4xl text-[rgb(var(--muted))]/70">📱</span>
                <span className="mt-3 font-semibold text-[rgb(var(--text))]">{t("mobiles")}</span>
              </Link>
              <Link
                href="/shop?category=ACCESSORY"
                className="flex flex-col items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-8 text-center shadow-sm transition-all duration-200 hover:border-[rgb(var(--border))] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                <span className="text-4xl text-[rgb(var(--muted))]/70">⌚</span>
                <span className="mt-3 font-semibold text-[rgb(var(--text))]">{t("accessories")}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Featured products */}
        <section className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))] px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-7xl">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-lg font-semibold tracking-tight text-[rgb(var(--text))]">
                {t("featuredProducts")}
              </h2>
              <Link
                href="/shop"
                className="text-sm font-medium text-[rgb(var(--primary))] transition-colors duration-200 hover:underline focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                {t("viewAll")}
              </Link>
            </div>
            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((p, i) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    newBadge={i === 0}
                    topBadge={i === 1}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-12 text-center text-[rgb(var(--muted))]">
                <p>{t("noProductsFound")}</p>
                <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
                  {t("shopNow")}
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Trust / highlights */}
        <section className="border-b border-[rgb(var(--border))]/40 bg-[rgb(var(--card))]/30 px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))] p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))]">
                  <IconCheckCircle className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-semibold text-[rgb(var(--text))]">{t("verifiedMerchants")}</h3>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("trustVerifiedDesc")}</p>
              </div>
              <div className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))] p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))]">
                  <IconBolt className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-semibold text-[rgb(var(--text))]">{t("fastCheckout")}</h3>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("trustFastDesc")}</p>
              </div>
              <div className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))] p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))]">
                  <IconShield className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-semibold text-[rgb(var(--text))]">{t("secureOrders")}</h3>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("trustSecureDesc")}</p>
              </div>
              <div className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))] p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))]">
                  <IconStore className="h-6 w-6" />
                </div>
                <h3 className="mt-3 font-semibold text-[rgb(var(--text))]">{t("multiStoreMarketplace")}</h3>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("trustMultiDesc")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[rgb(var(--border))] bg-[rgb(var(--card))] text-[rgb(var(--text))]">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xl font-bold">MyShop</p>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">{t("shopSubtitle")}</p>
              </div>
              <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Link href="/shop" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">
                  {t("home")}
                </Link>
                <Link href="/shop?category=MOBILE" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">
                  {t("mobiles")}
                </Link>
                <Link href="/shop?category=ACCESSORY" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">
                  {t("accessories")}
                </Link>
                <Link href="/shop/cart" className="text-[rgb(var(--muted))] transition-colors duration-200 hover:text-[rgb(var(--text))]">
                  {t("cart")}
                </Link>
              </nav>
            </div>
            <div className="mt-6 border-t border-[rgb(var(--border))] pt-6 text-center text-sm text-[rgb(var(--muted))]">
              © {new Date().getFullYear()} MyShop. {t("rightsReserved")}
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
