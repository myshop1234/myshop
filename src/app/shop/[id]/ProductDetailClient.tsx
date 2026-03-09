"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/app/components/LocaleProvider";
import { authedFetch } from "@/lib/authed-fetch";
import { getStoreBadge } from "@/lib/storeBadge";
import { AddToCartButton } from "../products/[slug]/AddToCartButton";

type ReviewModalProps = {
  type: "product" | "store";
  orderId: string;
  productId?: string;
  onClose: () => void;
  onSuccess: () => void;
};

function ReviewModal({ type, orderId, productId, onClose, onSuccess }: ReviewModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const title = type === "product" ? "Rate this product" : "Rate this store";

  const handleSubmit = async () => {
    if (rating < 1 || rating > 5) return;
    setLoading(true);
    try {
      const url = type === "product" ? "/api/product-reviews" : "/api/store-reviews";
      const body =
        type === "product"
          ? { orderId, productId, rating, comment: comment.trim() || undefined }
          : { orderId, rating, comment: comment.trim() || undefined };
      const res = await authedFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        onSuccess();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onClick={(e) => !loading && e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="review-modal-title" className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">
          {title}
        </h2>
        <div className="mb-4 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              className="text-2xl leading-none transition hover:opacity-80"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
            >
              {n <= rating ? "⭐" : "☆"}
            </button>
          ))}
        </div>
        <label className="mb-2 block text-sm font-medium text-[rgb(var(--text))]">
          Comment (optional)
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className="mb-4 w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-sm text-[rgb(var(--text))]"
          placeholder="Optional comment"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={rating < 1 || loading}
            className="rounded-lg bg-[rgb(var(--primary))] px-4 py-2 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "…" : "Submit"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-[rgb(var(--border))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

type ProductReviewsData = {
  avg_rating: number;
  reviews_count: number;
  latest: { rating: number; comment: string | null; created_at: string }[];
};

type StoreReviewsData = {
  avg_rating: number;
  reviews_count: number;
  latest: { rating: number; comment: string | null; created_at: string }[];
};

type Eligibility = {
  canReviewProduct: boolean;
  eligibleProductOrderId: string | null;
  canReviewStore: boolean;
  eligibleStoreOrderId: string | null;
};

const LOW_STOCK_THRESHOLD = 5;

type Data = {
  product: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    avg_rating: number;
    reviews_count: number;
    stock: number | null;
    is_unlimited: boolean;
    image_url?: string | null;
  };
  store: {
    name: string;
    slug?: string;
    is_verified: boolean;
    avg_rating: number;
    reviews_count: number;
  } | null;
  productReviews: ProductReviewsData;
  storeReviews: StoreReviewsData;
  eligibility: Eligibility;
  recentPurchasesCount: number;
};

const SHORT_NAME_MAX = 36;

function StarRating({ rating }: { rating: number }) {
  const r = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <span className="inline-flex gap-0.5 text-amber-500" aria-label={`${r} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} aria-hidden>
          {n <= r ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}

export function ProductDetailClient({ data }: { data: Data }) {
  const { t } = useLocale();
  const router = useRouter();
  const heroRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<"product" | "store">("product");
  const [eligibility, setEligibility] = useState<Eligibility>(data.eligibility);
  const [reviewModal, setReviewModal] = useState<"product" | "store" | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const { product, store, productReviews, storeReviews } = data;
  const storeBadge = store ? getStoreBadge(store.avg_rating, store.reviews_count) : null;
  const unlimited = product.is_unlimited === true;
  const stock = product.stock != null ? Number(product.stock) : null;
  const outOfStock = !unlimited && (stock === null || stock <= 0);
  const lowStock = !unlimited && stock != null && stock > 0 && stock <= LOW_STOCK_THRESHOLD;
  const shortName =
    product.name.length > SHORT_NAME_MAX ? `${product.name.slice(0, SHORT_NAME_MAX)}…` : product.name;

  const refetchEligibility = () => {
    authedFetch(`/api/shop/product/${product.id}/review-eligibility`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body: Eligibility | null) => {
        if (body) setEligibility(body);
      })
      .catch(() => {});
  };

  useEffect(() => {
    let cancelled = false;
    authedFetch(`/api/shop/product/${product.id}/review-eligibility`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body: Eligibility | null) => {
        if (!cancelled && body) setEligibility(body);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setShowStickyBar(!entry.isIntersecting),
      { threshold: 0, rootMargin: "0px 0px 0px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleReviewSuccess = () => {
    router.refresh();
    refetchEligibility();
  };

  const MAX_QTY_PER_PRODUCT = 5;
  const maxQty = outOfStock ? 0 : Math.min(MAX_QTY_PER_PRODUCT, unlimited ? 99 : Math.max(1, stock ?? 1));
  const [quantity, setQuantity] = useState(1);
  const qty = Math.max(1, Math.min(maxQty, quantity));

  return (
    <div className="mx-auto max-w-7xl min-w-0 px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
      <Link
        href="/shop"
        className="mb-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--muted))] transition-all duration-200 hover:border-[rgb(var(--border))]/80 hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] sm:mb-8"
      >
        ← {t("backToShop")}
      </Link>

      <div ref={heroRef} className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left column: product image */}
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

        {/* Middle column: vendor trust block, title, rating, product info table */}
        <div className="min-w-0 lg:col-span-5">
          {store && (
            <div className="mb-4 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/50 px-4 py-3.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="font-medium text-[rgb(var(--text))]">{store.name}</span>
                {store.is_verified && (
                  <span className="rounded-lg bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-400">
                    Verified
                  </span>
                )}
                {storeBadge && (
                  <span
                    className={`rounded-lg px-2 py-0.5 text-xs font-medium ${
                      storeBadge.color === "gold"
                        ? "bg-amber-500/20 text-amber-400"
                        : storeBadge.color === "green"
                          ? "bg-green-600/20 text-green-400"
                          : "bg-blue-600/20 text-blue-400"
                    }`}
                  >
                    {storeBadge.label}
                  </span>
                )}
                {store.reviews_count > 0 && (
                  <span className="flex items-center gap-1 text-sm text-[rgb(var(--muted))]">
                    <span className="text-amber-500" aria-hidden>★</span>
                    <span>{Number(store.avg_rating).toFixed(1)}</span>
                    <span className="text-[rgb(var(--muted))]/80">({store.reviews_count})</span>
                  </span>
                )}
                {data.recentPurchasesCount > 0 && (
                  <span className="text-xs text-amber-400/90">
                    🔥 {t("soldRecently", data.recentPurchasesCount)}
                  </span>
                )}
              </div>
            </div>
          )}

          <h1 className="text-xl font-bold tracking-tight text-[rgb(var(--text))] break-words sm:text-2xl lg:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 flex items-center gap-2 text-sm text-[rgb(var(--muted))]">
            <StarRating rating={product.avg_rating} />
            <span>
              {product.reviews_count > 0
                ? `${Number(product.avg_rating).toFixed(1)} (${product.reviews_count} reviews)`
                : "No reviews yet"}
            </span>
          </p>

          {/* Product information table */}
          <div className="mt-6 rounded-xl border border-[rgb(var(--border))]/50 bg-[rgb(var(--card))]/50 overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[rgb(var(--border))]/50">
                <tr>
                  <td className="py-3 pl-4 font-medium text-[rgb(var(--muted))]">Price</td>
                  <td className="py-3 pr-4 text-right font-semibold text-[rgb(var(--text))]">
                    {Number(product.price).toFixed(2)} {product.currency}
                  </td>
                </tr>
                {store && (
                  <tr>
                    <td className="py-3 pl-4 font-medium text-[rgb(var(--muted))]">Vendor</td>
                    <td className="py-3 pr-4 text-right text-[rgb(var(--text))]">
                      {store.name}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-3 pl-4 font-medium text-[rgb(var(--muted))]">Availability</td>
                  <td className="py-3 pr-4 text-right">
                    {outOfStock ? (
                      <span className="text-red-400">{t("outOfStock")}</span>
                    ) : unlimited ? (
                      <span className="text-[rgb(var(--text))]">{t("inStockLabel")}</span>
                    ) : (
                      <span className="text-[rgb(var(--text))]">{stock} in stock</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pl-4 font-medium text-[rgb(var(--muted))]">Rating</td>
                  <td className="py-3 pr-4 text-right">
                    {product.reviews_count > 0
                      ? `${Number(product.avg_rating).toFixed(1)} (${product.reviews_count} reviews)`
                      : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Right column: sticky buy box */}
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 rounded-xl border border-[rgb(var(--border))]/70 bg-[rgb(var(--card))] p-5 shadow-sm sm:p-6">
            <p className="text-xl font-bold text-[rgb(var(--primary))] sm:text-2xl">
              {Number(product.price).toFixed(2)} {product.currency}
            </p>

            {/* Social proof row */}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[rgb(var(--muted))]">
              {product.reviews_count > 0 && (
                <span className="flex items-center gap-1">
                  <span className="text-amber-500" aria-hidden>★</span>
                  {Number(product.avg_rating).toFixed(1)} ({product.reviews_count})
                </span>
              )}
              {data.recentPurchasesCount > 0 && (
                <span>{t("soldRecently", data.recentPurchasesCount)}</span>
              )}
              {!outOfStock && (
                <span className="text-green-500/90">
                  {lowStock ? t("lowStockLeft", stock!) : t("inStockLabel")}
                </span>
              )}
            </div>

            {outOfStock && (
              <p className="mt-2 text-sm font-medium text-red-400" role="status">
                {t("outOfStock")}
              </p>
            )}

            {!outOfStock && (
              <div className="mt-5">
                <label htmlFor="qty-id" className="mb-2 block text-sm font-medium text-[rgb(var(--muted))]">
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
                    id="qty-id"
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
            )}

            <div className="mt-6 space-y-3">
              {outOfStock ? (
                <span
                  className="inline-block w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/20 py-3.5 text-center text-sm font-medium text-[rgb(var(--muted))] cursor-not-allowed"
                  aria-disabled="true"
                >
                  {t("outOfStock")}
                </span>
              ) : (
                <>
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
                </>
              )}
            </div>

            <p className="mt-5 text-xs leading-relaxed text-[rgb(var(--muted))]">
              {t("protectionText")}
            </p>
          </div>
        </div>
      </div>

      {/* Description section — own clear section below top area */}
      {product.description && (
        <section className="mt-10 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/40 px-5 py-6 sm:px-6 sm:py-8" aria-labelledby="product-description-heading">
          <h2 id="product-description-heading" className="mb-4 text-base font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:text-lg">
            Description
          </h2>
          <p className="max-w-3xl leading-relaxed text-[rgb(var(--text))]">
            {product.description}
          </p>
        </section>
      )}

      {/* About the seller / vendor trust section */}
      {store && (
        <section className="mt-10 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/40 px-5 py-6 sm:px-6 sm:py-8" aria-labelledby="about-seller-heading">
          <h2 id="about-seller-heading" className="mb-4 text-base font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:text-lg">
            About the seller
          </h2>
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-4 sm:p-5">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[rgb(var(--text))]">{store.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 gap-y-1">
                {store.is_verified && (
                  <span className="rounded-md bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-400">
                    {t("verifiedLabel")}
                  </span>
                )}
                {storeBadge && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                      storeBadge.color === "gold"
                        ? "bg-amber-500/20 text-amber-400"
                        : storeBadge.color === "green"
                          ? "bg-green-600/20 text-green-400"
                          : "bg-blue-600/20 text-blue-400"
                    }`}
                  >
                    {storeBadge.label}
                  </span>
                )}
                {store.reviews_count > 0 && (
                  <span className="flex items-center gap-1 text-sm text-[rgb(var(--muted))]">
                    <StarRating rating={store.avg_rating} />
                    <span>{Number(store.avg_rating).toFixed(1)}</span>
                    <span>({store.reviews_count} {store.reviews_count === 1 ? "review" : "reviews"})</span>
                  </span>
                )}
              </div>
            </div>
            {store.slug && (
              <Link
                href={`/store/${store.slug}`}
                className="shrink-0 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
              >
                {t("visitStore")}
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Reviews section — structured and prominent */}
      <section className="mt-10" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="mb-4 text-base font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:text-lg">
          Reviews
        </h2>
      <div className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/40 overflow-hidden p-4 sm:p-6">
        <div className="flex gap-1 rounded-lg bg-[rgb(var(--bg))]/40 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("product")}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] ${
              activeTab === "product"
                ? "bg-[rgb(var(--primary))]/15 text-[rgb(var(--primary))]"
                : "text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))]"
            }`}
          >
            Product Reviews
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("store")}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] ${
              activeTab === "store"
                ? "bg-[rgb(var(--primary))]/15 text-[rgb(var(--primary))]"
                : "text-[rgb(var(--muted))] hover:bg-[rgb(var(--border))]/10 hover:text-[rgb(var(--text))]"
            }`}
          >
            Store Reviews
          </button>
        </div>
        <div className="mt-5">
          {activeTab === "product" && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-semibold text-[rgb(var(--text))]">Product Reviews</h3>
                {productReviews.reviews_count > 0 && (
                  <span className="flex items-center gap-1.5 rounded-md bg-[rgb(var(--bg))]/50 px-2.5 py-1 text-sm text-[rgb(var(--muted))]">
                    <StarRating rating={productReviews.avg_rating} />
                    <span>{Number(productReviews.avg_rating).toFixed(1)} · {productReviews.reviews_count} review{productReviews.reviews_count === 1 ? "" : "s"}</span>
                  </span>
                )}
              </div>
              {eligibility.canReviewProduct && eligibility.eligibleProductOrderId && (
                <div className="mb-5">
                  <button
                    type="button"
                    onClick={() => setReviewModal("product")}
                    className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
                  >
                    Rate this product
                  </button>
                </div>
              )}
              {productReviews.reviews_count === 0 && (
                <p className="text-sm text-[rgb(var(--muted))]">No product reviews yet.</p>
              )}
              {productReviews.reviews_count > 0 ? (
                <ul className="space-y-5">
                  {productReviews.latest.map((r, i) => (
                    <li
                      key={i}
                      className="rounded-xl border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <StarRating rating={r.rating} />
                        <span className="text-[rgb(var(--muted))]">
                          {new Date(r.created_at).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      {r.comment && (
                        <p className="mt-2.5 text-sm leading-relaxed text-[rgb(var(--text))]">{r.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
          {activeTab === "store" && (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-semibold text-[rgb(var(--text))]">Store Reviews</h3>
                {storeReviews.reviews_count > 0 && (
                  <span className="flex items-center gap-1.5 rounded-md bg-[rgb(var(--bg))]/50 px-2.5 py-1 text-sm text-[rgb(var(--muted))]">
                    <StarRating rating={storeReviews.avg_rating} />
                    <span>{Number(storeReviews.avg_rating).toFixed(1)} · {storeReviews.reviews_count} review{storeReviews.reviews_count === 1 ? "" : "s"}</span>
                  </span>
                )}
              </div>
              {eligibility.canReviewStore && eligibility.eligibleStoreOrderId && (
                <div className="mb-5">
                  <button
                    type="button"
                    onClick={() => setReviewModal("store")}
                    className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
                  >
                    Rate this store
                  </button>
                </div>
              )}
              {storeReviews.reviews_count === 0 && (
                <p className="text-sm text-[rgb(var(--muted))]">No store reviews yet.</p>
              )}
              {storeReviews.reviews_count > 0 ? (
                <ul className="space-y-5">
                  {storeReviews.latest.map((r, i) => (
                    <li
                      key={i}
                      className="rounded-xl border border-[rgb(var(--border))]/40 bg-[rgb(var(--bg))]/30 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <StarRating rating={r.rating} />
                        <span className="text-[rgb(var(--muted))]">
                          {new Date(r.created_at).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      {r.comment && (
                        <p className="mt-2.5 text-sm leading-relaxed text-[rgb(var(--text))]">{r.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </div>
      </div>
      </section>

      {/* Related products / More from store */}
      <section className="mt-10 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/40 px-5 py-6 sm:px-6 sm:py-8" aria-labelledby="related-heading">
        <h2 id="related-heading" className="mb-4 text-base font-semibold uppercase tracking-wider text-[rgb(var(--muted))] sm:text-lg">
          Related products
        </h2>
        {store?.slug ? (
          <>
            <p className="mb-4 text-sm text-[rgb(var(--text))]">
              Browse more from this seller on their store.
            </p>
            <Link
              href={`/store/${store.slug}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-4 py-3 text-sm font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
            >
              {t("visitStore")} — {store.name}
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-[rgb(var(--muted))]">
              Visit the shop to discover more products.
            </p>
            <Link
              href="/shop"
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))]/90 px-4 py-3 text-sm font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/15 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))]"
            >
              {t("backToShop")}
            </Link>
          </>
        )}
      </section>

      {reviewModal === "product" && eligibility.eligibleProductOrderId && (
        <ReviewModal
          type="product"
          orderId={eligibility.eligibleProductOrderId}
          productId={product.id}
          onClose={() => setReviewModal(null)}
          onSuccess={handleReviewSuccess}
        />
      )}
      {reviewModal === "store" && eligibility.eligibleStoreOrderId && (
        <ReviewModal
          type="store"
          orderId={eligibility.eligibleStoreOrderId}
          onClose={() => setReviewModal(null)}
          onSuccess={handleReviewSuccess}
        />
      )}

      {/* Sticky buy bar (visible when scrolled past hero) */}
      {showStickyBar && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[rgb(var(--border))]/80 bg-[rgb(var(--card))]/95 backdrop-blur-md px-3 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.15)] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
          role="complementary"
          aria-label="Buy bar"
        >
          <div className="mx-auto flex max-w-6xl min-w-0 items-center gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[rgb(var(--text))]">{shortName}</p>
              <p className="mt-0.5 flex items-center gap-2 text-xs text-[rgb(var(--muted))]">
                <span className="font-semibold text-[rgb(var(--text))]">
                  {Number(product.price).toFixed(2)} {product.currency}
                </span>
                <span aria-hidden>·</span>
                <span className="flex items-center gap-0.5">
                  <span aria-hidden>⭐</span>
                  {product.reviews_count > 0
                    ? `${Number(product.avg_rating).toFixed(1)} (${product.reviews_count})`
                    : "—"}
                </span>
              </p>
            </div>
            <div className="shrink-0">
              {outOfStock ? (
                <span
                  className="inline-block rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/20 px-4 py-2.5 text-sm font-medium text-[rgb(var(--muted))] cursor-not-allowed sm:px-5"
                  aria-disabled="true"
                >
                  {t("outOfStock")}
                </span>
              ) : (
                <AddToCartButton
                  product={{
                    id: product.id,
                    slug: product.id,
                    name_ar: product.name,
                    price_iqd: product.price,
                  }}
                  className="min-h-[44px] rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[rgb(var(--bg))] transition hover:opacity-90 sm:px-5"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
