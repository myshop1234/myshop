"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/app/components/LocaleProvider";
import { AddToCartButton } from "./AddToCartButton";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url?: string | null;
};

type StoreInfo = {
  name: string;
  slug: string;
  is_verified: boolean;
};

export function ProductDetailContent({
  product,
  store = null,
}: {
  product: Product;
  store?: StoreInfo | null;
}) {
  const { t } = useLocale();
  const [quantity, setQuantity] = useState(1);

  const maxQty = 99;
  const qty = Math.max(1, Math.min(maxQty, quantity));

  return (
    <div className="mx-auto max-w-7xl min-w-0 px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
      <Link
        href="/shop"
        className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-3 py-2 text-sm font-medium text-[rgb(var(--muted))] transition-all duration-200 hover:border-[rgb(var(--border))]/80 hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:mb-8 sm:px-4 sm:py-2.5"
      >
        ← {t("backToShop")}
      </Link>

      <div className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left column: product image — mobile-first prominent */}
        <div className="lg:col-span-4">
          <div className="overflow-hidden rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] shadow-sm">
            <div className="aspect-square min-h-[220px] w-full overflow-hidden sm:min-h-[200px]">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-4 sm:p-6">
                  <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[rgb(var(--bg))]/60 text-5xl text-[rgb(var(--muted))]/50" aria-hidden>
                    📦
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Middle column: vendor block, title, info table, description */}
        <div className="min-w-0 lg:col-span-5">
          {store && (
            <div className="mb-3 rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/50 px-3 py-2.5 sm:mb-4 sm:px-4 sm:py-3">
              <div className="flex flex-wrap items-center gap-2 gap-y-1">
                <Link
                  href={`/store/${store.slug}`}
                  className="font-medium text-[rgb(var(--text))] transition-colors duration-200 hover:text-[rgb(var(--primary))] hover:underline focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] rounded-lg"
                >
                  {store.name}
                </Link>
                {store.is_verified && (
                  <span className="rounded-lg bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-400">
                    Verified
                  </span>
                )}
                <Link
                  href={`/store/${store.slug}`}
                  className="ml-auto text-sm font-medium text-[rgb(var(--primary))] transition-colors duration-200 hover:underline focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                >
                  {t("visitStore")}
                </Link>
              </div>
            </div>
          )}

          <h1 className="text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-2xl lg:text-3xl break-words">
            {product.name}
          </h1>

          {/* Product information table */}
          <div className="mt-4 rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/50 overflow-hidden sm:mt-6">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[rgb(var(--border))]/50">
                <tr>
                  <td className="py-2.5 pl-3 font-medium text-[rgb(var(--muted))] sm:py-3 sm:pl-4">Price</td>
                  <td className="py-2.5 pr-3 text-right font-semibold text-[rgb(var(--text))] sm:py-3 sm:pr-4">
                    {Number(product.price).toFixed(2)} {product.currency}
                  </td>
                </tr>
                {store && (
                  <tr>
                    <td className="py-2.5 pl-3 font-medium text-[rgb(var(--muted))] sm:py-3 sm:pl-4">Vendor</td>
                    <td className="py-2.5 pr-3 text-right sm:py-3 sm:pr-4">
                      <Link href={`/store/${store.slug}`} className="text-[rgb(var(--primary))] hover:underline">
                        {store.name}
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {product.description && (
            <div className="mt-4 rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--bg))]/30 px-3 py-3 sm:mt-6 sm:px-5 sm:py-4">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[rgb(var(--muted))]">
                Description
              </h2>
              <p className="leading-relaxed text-[rgb(var(--text))]">
                {product.description}
              </p>
            </div>
          )}

        </div>

        {/* Right column: sticky buy box — mobile: comfortable spacing */}
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] p-4 shadow-sm sm:p-5">
            <p className="text-xl font-bold text-[rgb(var(--primary))] sm:text-2xl">
              {Number(product.price).toFixed(2)} {product.currency}
            </p>

            <div className="mt-3 sm:mt-4">
              <label htmlFor="qty-slug" className="mb-1.5 block text-sm font-medium text-[rgb(var(--muted))]">
                {t("quantity")}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t("decreaseQuantity")}
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/50 text-[rgb(var(--text))] text-lg transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                >
                  −
                </button>
                <input
                  id="qty-slug"
                  type="number"
                  min={1}
                  max={maxQty}
                  value={qty}
                  onChange={(e) => setQuantity(Math.max(1, Math.min(maxQty, parseInt(e.target.value, 10) || 1)))}
                  className="h-11 min-h-[44px] w-16 rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-2 text-center text-base font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                />
                <button
                  type="button"
                  aria-label={t("increaseQuantity")}
                  onClick={() => setQuantity((prev) => Math.min(maxQty, prev + 1))}
                  className="flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/50 text-[rgb(var(--text))] text-lg transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-3 sm:mt-5">
              <AddToCartButton
                product={{
                  id: product.id,
                  slug: product.id,
                  name_ar: product.name,
                  price_iqd: product.price,
                }}
                quantity={qty}
                className="w-full min-h-[48px] rounded-xl bg-[rgb(var(--primary))] px-6 py-3.5 text-base font-semibold text-[rgb(var(--bg))] shadow-md transition-all duration-200 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              />
              <Link
                href="/shop/cart"
                className="flex w-full min-h-[48px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-6 py-3.5 text-base font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                {t("buyNow")}
              </Link>
            </div>

            <p className="mt-3 text-xs text-[rgb(var(--muted))] sm:mt-4">
              {t("protectionText")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
