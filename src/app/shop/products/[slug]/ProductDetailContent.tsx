"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/app/components/LocaleProvider";
import { AddToCartButton } from "./AddToCartButton";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  image_url?: string | null;
  product_type?: string;
  created_at?: string | null;
  stock?: number | null;
  is_unlimited?: boolean;
  delivery_automatic?: boolean | null;
  delivery_method?: string | null;
};

type StoreReviewItem = { rating: number; comment: string | null; created_at: string };

type StoreOtherProduct = { id: string; name: string; price: number; currency: string; image_url?: string | null; product_type?: string };

type StoreInfo = {
  name: string;
  slug: string;
  is_verified: boolean;
  logo_url: string | null;
  rating: { avg: number; count: number };
  salesCount: number;
  productsCount: number;
  disputesCount: number;
  store_terms: string | null;
  reviewsLatest: StoreReviewItem[];
  otherProducts: StoreOtherProduct[];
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
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [stickyBarHidden, setStickyBarHidden] = useState(false);
  const lineSentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!store?.otherProducts?.length) return;
    const el = lineSentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => setStickyBarHidden(e.isIntersecting),
      { rootMargin: "-1px 0px 0px 0px", threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [store?.otherProducts?.length]);

  const maxQty = 99;
  const qty = Math.max(1, Math.min(maxQty, quantity));

  const maxDescriptionLength = 400;
  const description = product.description ?? "";
  const isLongDescription = description.length > maxDescriptionLength;
  const descriptionToShow = !descriptionExpanded && isLongDescription
    ? description.slice(0, maxDescriptionLength).trim() + "…"
    : description;

  return (
    <div className="mx-auto max-w-7xl min-w-0 px-3 pt-1 pb-4 sm:px-6 sm:pt-2 sm:pb-8 lg:px-8">
      <h1 className="mt-8 mb-2 text-xl font-bold tracking-tight text-[rgb(var(--text))] break-words sm:mt-10 sm:mb-3 sm:text-2xl lg:text-3xl">
        {product.name}
      </h1>

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12 lg:gap-6">
        {/* اسم التاجر — يوازي عرض عمود الصورة (lg:col-span-4) */}
        {store && (
          <div className="lg:col-span-4 lg:row-start-1">
            <div className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card-elevated))]/90 px-3 py-2.5 sm:px-4 sm:py-3">
              <div className="flex flex-wrap items-start gap-2 gap-y-1">
                {store.logo_url ? (
                  <Link href={`/store/${store.slug}`} className="shrink-0 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 rounded-lg">
                    <img src={store.logo_url} alt="" className="h-8 w-8 rounded-lg border border-[rgb(var(--border))]/60 object-cover" />
                  </Link>
                ) : null}
                <div className="min-w-0">
                  <div className="inline-flex flex-wrap items-center gap-2">
                    <Link
                      href={`/store/${store.slug}`}
                      className="font-medium text-[rgb(var(--text))] transition-colors duration-200 hover:text-[rgb(var(--primary))] hover:underline focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] rounded-lg"
                    >
                      {store.name}
                    </Link>
                    {store.is_verified && (
                      <span className="rounded-lg bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-400 shrink-0">
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[rgb(var(--muted))]">
                    <span className="inline-flex gap-0.5 text-amber-500" aria-label={store.rating.count > 0 ? `${Math.round(store.rating.avg)} out of 5 stars` : undefined} aria-hidden={store.rating.count === 0}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n}>{n <= Math.min(5, Math.max(0, Math.round(store.rating.avg))) ? "★" : "☆"}</span>
                      ))}
                    </span>
                    <span>{store.rating.count > 0 ? store.rating.avg.toFixed(1) : "—"}</span>
                    <span aria-hidden className="text-[rgb(var(--border))]">|</span>
                    <span>{t("storeSalesCount")} ({store.salesCount})</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Left column: product image فقط */}
        <div className={`lg:col-span-4 ${store ? " lg:row-start-2" : ""}`}>
          <div className="overflow-hidden rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] shadow-sm">
            <div className="aspect-square min-h-[220px] w-full overflow-hidden sm:min-h-[200px]">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt=""
                  className="h-full w-full object-cover object-top"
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

        {/* Middle column: جدول واحد لكل المعلومات ما عدا الديسكربشن */}
        <div className={`min-w-0 lg:col-span-5 ${store ? " lg:row-start-2" : ""}`}>
          <div className="mt-4 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card-elevated))]/90 overflow-hidden sm:mt-6">
            <table className="w-full text-base">
              <tbody className="divide-y divide-[rgb(var(--border))]/40">
                <tr className="bg-[rgb(var(--card))]">
                  <td className="py-2 pl-4 font-medium text-[rgb(var(--muted))] sm:py-2.5 sm:pl-5">{t("productType")}</td>
                  <td className="py-2 pr-4 text-right text-[rgb(var(--text))] sm:py-2.5 sm:pr-5">
                    {product.product_type === "digital" ? t("productTypeDigital") : t("productTypePhysical")}
                  </td>
                </tr>
                <tr className="bg-[rgb(var(--card-elevated))]/50">
                  <td className="py-2 pl-4 font-medium text-[rgb(var(--muted))] sm:py-2.5 sm:pl-5">{t("deliveryAutomatic")}</td>
                  <td className="py-2 pr-4 text-right text-[rgb(var(--text))] sm:py-2.5 sm:pr-5">
                    {(product.delivery_automatic ?? product.product_type === "digital") ? t("deliveryAutomaticYes") : t("deliveryAutomaticNo")}
                  </td>
                </tr>
                <tr className="bg-[rgb(var(--card))]">
                  <td className="py-2 pl-4 font-medium text-[rgb(var(--muted))] sm:py-2.5 sm:pl-5">{t("publishDate")}</td>
                  <td className="py-2 pr-4 text-right text-[rgb(var(--text))] sm:py-2.5 sm:pr-5">
                    {product.created_at ? new Date(product.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—"}
                  </td>
                </tr>
                <tr className="bg-[rgb(var(--card-elevated))]/50">
                  <td className="py-2 pl-4 font-medium text-[rgb(var(--muted))] sm:py-2.5 sm:pl-5">{t("remainingQuantity")}</td>
                  <td className="py-2 pr-4 text-right text-[rgb(var(--text))] sm:py-2.5 sm:pr-5">
                    {product.is_unlimited ? t("unlimitedStock") : (product.stock ?? 0)}
                  </td>
                </tr>
                <tr className="bg-[rgb(var(--card))]">
                  <td className="py-2 pl-4 font-medium text-[rgb(var(--muted))] sm:py-2.5 sm:pl-5">{t("deliveryMethod")}</td>
                  <td className="py-2 pr-4 text-right text-[rgb(var(--text))] sm:py-2.5 sm:pr-5">
                    {product.delivery_method ?? (product.product_type === "digital" ? t("deliveryMethodDownload") : t("deliveryMethodShipping"))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* الديسكربشن ثم خط فاصل ثم معلومات حول التاجر */}
        {(product.description || store) && (
          <div className={`mt-2 min-w-0 lg:col-span-6 sm:mt-3 ${store ? " lg:row-start-3" : " lg:row-start-2"}`}>
            <div>
              {product.description && (
                <>
                  <h2 className="w-full rounded-xl border border-[rgb(var(--border))]/35 bg-[rgb(var(--card-elevated))]/90 px-3 py-2 text-sm font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:px-4 sm:py-2.5">
                    Description
                  </h2>
              <p className="mt-3 ps-5 leading-loose text-[rgb(var(--text))] sm:mt-4 sm:ps-6">
                {descriptionToShow}
              </p>
              {isLongDescription && (
                <button
                  type="button"
                  onClick={() => setDescriptionExpanded((e) => !e)}
                  className="mt-2 ps-5 text-xs font-medium text-[rgb(var(--primary))] hover:underline sm:ps-6"
                >
                  {descriptionExpanded ? t("readLess") : t("readMore")}
                </button>
              )}
                </>
              )}
              {store && (
                <>
                  <hr className="my-4 -mr-6 border-0 border-t border-[rgb(var(--border))]/50 sm:my-5 sm:-mr-10 lg:-mr-[45%]" />
                  {/* صندوق واحد: About the store + اللوجو والاسم وVerified والنجوم والمبيعات */}
                  <div className="w-full rounded-xl border border-[rgb(var(--border))]/35 bg-[rgb(var(--card-elevated))]/90 overflow-hidden">
                    <h2 className="px-3 py-2 text-sm font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:px-4 sm:py-2.5">
                      {t("aboutStore")}
                    </h2>
                    <div className="border-t border-[rgb(var(--border))]/35 px-3 pb-3 pt-2 sm:px-4 sm:pb-4 sm:pt-2.5">
                      <div className="flex flex-wrap items-start gap-x-2 gap-y-1 text-sm sm:gap-x-3 sm:text-[0.9375rem]">
                        {store.logo_url ? (
                          <Link href={`/store/${store.slug}`} className="shrink-0 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] rounded-lg">
                            <img src={store.logo_url} alt="" className="h-8 w-8 rounded-lg border border-[rgb(var(--border))]/60 object-cover" />
                          </Link>
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0">
                            <Link href={`/store/${store.slug}`} className="truncate font-medium text-[rgb(var(--primary))] hover:underline">
                              {store.name}
                            </Link>
                            {store.is_verified && (
                              <span className="shrink-0 text-xs font-medium text-green-500 sm:text-sm">Verified</span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] sm:text-[0.8125rem]">
                            <span className="inline-flex gap-0.5 text-amber-500" aria-hidden>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <span key={n}>{n <= Math.min(5, Math.max(0, Math.round(store.rating.avg))) ? "★" : "☆"}</span>
                              ))}
                            </span>
                            <span>{store.rating.count > 0 ? store.rating.avg.toFixed(1) : "—"}</span>
                            <span aria-hidden className="text-[rgb(var(--border))]">|</span>
                            <span>{t("storeSalesCount")} ({store.salesCount})</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* مربع يحيط بالجدول — إطار فقط بدون خطوط داخل */}
                  <div className="mt-3 rounded-xl border border-[rgb(var(--border))]/50 px-4 py-3 text-xs sm:text-[0.8125rem] lg:max-w-[95%]">
                    <table className="w-full max-w-full border-collapse">
                      <tbody>
                        <tr>
                          <td className="align-top py-2 pr-6">
                            <p className="text-[rgb(var(--muted))]">{t("productsAvailable")}</p>
                            <p className="mt-0.5 font-medium text-[rgb(var(--text))]">{store.productsCount}</p>
                          </td>
                          <td className="align-top py-2 pl-6 text-end">
                            <p className="text-[rgb(var(--muted))]">{t("status")}</p>
                            <p className="mt-0.5 font-medium text-[rgb(var(--text))]">{t("statusUnknown")}</p>
                          </td>
                        </tr>
                        <tr>
                          <td className="align-top py-2 pr-6">
                            <p className="text-[rgb(var(--muted))]">{t("completedTransactions")}</p>
                            <p className="mt-0.5 font-medium text-[rgb(var(--text))]">{store.salesCount}</p>
                          </td>
                          <td className="align-top py-2 pl-6 text-end">
                            <p className="text-[rgb(var(--muted))]">{t("disputesCount")}</p>
                            <p className="mt-0.5 font-medium text-[rgb(var(--text))]">{store.disputesCount}</p>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {/* شروط المتجر — نفس ستايل Description */}
                  <div className="mt-4">
                    <h2 className="w-full rounded-xl border border-[rgb(var(--border))]/35 bg-[rgb(var(--card-elevated))]/90 px-3 py-2 text-sm font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:px-4 sm:py-2.5">
                      {t("storeTerms")}
                    </h2>
                    {store.store_terms != null && store.store_terms.trim() !== "" ? (
                      <p className="mt-3 ps-5 whitespace-pre-wrap leading-loose text-[rgb(var(--text))] sm:mt-4 sm:ps-6 sm:text-[0.9375rem]">{store.store_terms}</p>
                    ) : (
                      <p className="mt-3 ps-5 text-sm text-[rgb(var(--muted))] sm:ps-6 sm:text-[0.8125rem]">{t("noStoreTermsYet")}</p>
                    )}
                  </div>
                  {/* تقييمات المتجر — نفس ستايل Description */}
                  <div className="mt-4">
                    <h2 className="w-full rounded-xl border border-[rgb(var(--border))]/35 bg-[rgb(var(--card-elevated))]/90 px-3 py-2 text-sm font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:px-4 sm:py-2.5">
                      {t("storeReviews")}
                    </h2>
                    {store.reviewsLatest.length > 0 ? (
                      <ul className="mt-3 space-y-2 ps-5 sm:mt-4 sm:ps-6 sm:space-y-2.5">
                        {store.reviewsLatest.map((r, i) => (
                          <li key={i}>
                            <div className="inline-block w-full max-w-2xl rounded-xl border border-[rgb(var(--border))]/40 bg-[rgb(var(--card))]/60 px-3 py-2.5 sm:px-4 sm:py-3">
                              <div className="flex flex-wrap items-center gap-2.5 text-base text-[rgb(var(--muted))] sm:text-lg">
                                <span className="inline-flex gap-1 text-amber-500 text-lg sm:text-xl" aria-hidden>
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <span key={n}>{n <= r.rating ? "★" : "☆"}</span>
                                  ))}
                                </span>
                                <span className="font-medium text-[rgb(var(--text))]">{r.rating}/5</span>
                                <span aria-hidden className="text-[rgb(var(--border))]">·</span>
                                <span>
                                  {new Date(r.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                                </span>
                              </div>
                              {r.comment && <p className="mt-2 text-sm text-[rgb(var(--text))] leading-relaxed sm:text-base">{r.comment}</p>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-3 ps-5 text-sm text-[rgb(var(--muted))] sm:ps-6 sm:text-[0.8125rem]">{t("noStoreReviewsYet")}</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* صف منفصل: الخط + منتجات من نفس المتجر — عند وصول الخط للشاشة نخفي الشريط */}
        {store && store.otherProducts.length > 0 && (
          <div className="mt-2 min-w-0 lg:col-span-6 lg:row-start-4 sm:mt-3">
            <div ref={lineSentinelRef} className="relative left-1/2 w-screen max-w-none sm:mt-2" style={{ marginLeft: "-50vw" }} aria-hidden>
              <hr className="border-0 border-t border-[rgb(var(--border))]/50" />
            </div>
            <div className="mt-4 ps-5 sm:ps-6">
              <p className="mb-2 text-sm font-semibold text-[rgb(var(--text))] sm:text-base">{t("productsFromThisStore")}</p>
              <div className="flex flex-wrap gap-3">
                {store.otherProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/shop/products/${p.id}`}
                    className="flex w-[calc(50%-0.375rem)] min-w-0 max-w-[140px] flex-col overflow-hidden rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/80 transition hover:border-[rgb(var(--border))] hover:shadow sm:max-w-[160px]"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[rgb(var(--card-elevated))]/50">
                      {p.image_url ? (
                        <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-2xl text-[rgb(var(--muted))]/40" aria-hidden>📦</span>
                      )}
                    </div>
                    <div className="p-2 min-w-0">
                      <p className="truncate text-xs font-medium text-[rgb(var(--text))] sm:text-sm">{p.name}</p>
                      <p className="mt-0.5 text-xs font-semibold text-[rgb(var(--primary))] sm:text-sm">{Number(p.price).toFixed(2)} {p.currency}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Right column: sticky — يبقى في مكانه، يختفي عند وصول خط الريفيو للشاشة */}
        <div className={`lg:col-span-3 ${store ? " lg:row-start-2 lg:row-span-2" : ""}`}>
          <div
            className={`rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] p-5 shadow-lg transition-opacity duration-200 sm:p-6 lg:sticky lg:top-24 lg:w-full lg:max-w-[26rem] ${stickyBarHidden ? "pointer-events-none opacity-0" : ""}`}
          >
            {/* المبلغ في صندوق منفصل */}
            <div className="rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card-elevated))]/80 px-5 py-4 text-center sm:px-6 sm:py-4.5">
              <p className="text-2xl font-bold text-[rgb(var(--primary))] sm:text-3xl">
                {Number(product.price).toFixed(2)} {product.currency}
              </p>
            </div>

            <div className="mt-4 sm:mt-5">
              <label htmlFor="qty-slug" className="mb-2 block text-base font-medium text-[rgb(var(--muted))]">
                {t("quantity")}
              </label>
              <div className="flex w-full items-center gap-2.5">
                <button
                  type="button"
                  aria-label={t("decreaseQuantity")}
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="flex h-12 w-12 min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/80 text-[rgb(var(--text))] text-xl transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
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
                  className="h-12 min-h-[48px] min-w-0 flex-1 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-3 text-center text-lg font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                />
                <button
                  type="button"
                  aria-label={t("increaseQuantity")}
                  onClick={() => setQuantity((prev) => Math.min(maxQty, prev + 1))}
                  className="flex h-12 w-12 min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/80 text-[rgb(var(--text))] text-xl transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-3 sm:mt-6 sm:space-y-4">
              <AddToCartButton
                product={{
                  id: product.id,
                  slug: product.id,
                  name_ar: product.name,
                  price_iqd: product.price,
                }}
                quantity={qty}
                className="w-full min-h-[52px] rounded-xl bg-[rgb(var(--primary))] px-6 py-4 text-lg font-semibold text-[rgb(var(--bg))] shadow-md transition-all duration-200 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              />
              <Link
                href="/shop/cart"
                className="flex w-full min-h-[52px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-6 py-4 text-lg font-medium text-[rgb(var(--text))] transition-all duration-200 hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                {t("buyNow")}
              </Link>
            </div>

            <p className="mt-4 text-sm text-[rgb(var(--muted))] sm:mt-5">
              {t("protectionText")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
