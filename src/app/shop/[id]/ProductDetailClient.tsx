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
  };
  store: {
    name: string;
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/shop"
        className="mb-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
      >
        ← {t("backToShop")}
      </Link>

      {/* Top Section (hero) */}
      <div
        ref={heroRef}
        className="flex flex-col gap-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm md:flex-row"
      >
        <div className="flex-shrink-0 md:w-80">
          <div className="aspect-square w-full overflow-hidden rounded-lg bg-[rgb(var(--bg))]/50">
            <div className="flex h-full w-full items-center justify-center text-6xl text-[rgb(var(--muted))]">
              📦
            </div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-[rgb(var(--text))]">{product.name}</h1>
          <p className="mt-2 flex items-center gap-1 text-sm text-[rgb(var(--muted))]">
            <span aria-hidden>⭐️</span>
            <span>
              {product.reviews_count > 0
                ? `${Number(product.avg_rating).toFixed(1)} (${product.reviews_count})`
                : "—"}
            </span>
          </p>
          {data.recentPurchasesCount > 0 && (
            <p className="mt-1 text-xs text-amber-600/90 dark:text-amber-400/80">
              🔥 {data.recentPurchasesCount} purchases in last 7 days
            </p>
          )}
          <p className="mt-3 text-xl font-bold text-[rgb(var(--text))]">
            {Number(product.price).toFixed(2)} {product.currency}
          </p>
          {outOfStock && (
            <p className="mt-2 text-sm font-medium text-red-500 dark:text-red-400" role="status">
              {t("outOfStock")}
            </p>
          )}
          {lowStock && !outOfStock && (
            <p className="mt-2 text-sm text-amber-600 dark:text-amber-400" role="status">
              {t("lowStockLeft", stock!)}
            </p>
          )}
          {store && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-[rgb(var(--text))]">{store.name}</span>
              {store.is_verified && (
                <span className="rounded-full bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-500">
                  Verified
                </span>
              )}
              {storeBadge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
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
              <span className="flex items-center gap-1 text-sm text-[rgb(var(--muted))]">
                <span aria-hidden>⭐️</span>
                <span>
                  {store.reviews_count > 0
                    ? `${Number(store.avg_rating).toFixed(1)} (${store.reviews_count})`
                    : "—"}
                </span>
              </span>
            </div>
          )}
          <div className="mt-6">
            {outOfStock ? (
              <span
                className="inline-block rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/20 px-5 py-2.5 text-sm font-medium text-[rgb(var(--muted))] cursor-not-allowed"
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
                className="rounded-lg bg-[rgb(var(--primary))] px-5 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
              />
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8">
        <div className="flex border-b border-[rgb(var(--border))]">
          <button
            type="button"
            onClick={() => setActiveTab("product")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
              activeTab === "product"
                ? "border-[rgb(var(--primary))] text-[rgb(var(--primary))]"
                : "border-transparent text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
            }`}
          >
            Product Reviews
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("store")}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
              activeTab === "store"
                ? "border-[rgb(var(--primary))] text-[rgb(var(--primary))]"
                : "border-transparent text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
            }`}
          >
            Store Reviews
          </button>
        </div>
        <div className="mt-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          {activeTab === "product" && (
            <div>
              <h3 className="mb-3 text-lg font-semibold text-[rgb(var(--text))]">Product Reviews</h3>
              {eligibility.canReviewProduct && eligibility.eligibleProductOrderId && (
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => setReviewModal("product")}
                    className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                  >
                    Rate this product
                  </button>
                </div>
              )}
              <p className="mb-4 text-sm text-[rgb(var(--text))]">
                {productReviews.reviews_count > 0 ? (
                  <>
                    <StarRating rating={productReviews.avg_rating} />
                    <span className="ml-2 text-[rgb(var(--muted))]">
                      {Number(productReviews.avg_rating).toFixed(1)} · {productReviews.reviews_count} review{productReviews.reviews_count === 1 ? "" : "s"}
                    </span>
                  </>
                ) : (
                  <span className="text-[rgb(var(--muted))]">No product reviews yet.</span>
                )}
              </p>
              {productReviews.reviews_count > 0 ? (
                <ul className="space-y-4">
                  {productReviews.latest.map((r, i) => (
                    <li
                      key={i}
                      className="border-b border-[rgb(var(--border))]/50 pb-4 last:border-0 last:pb-0"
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
                        <p className="mt-2 text-sm text-[rgb(var(--text))]">{r.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
          {activeTab === "store" && (
            <div>
              <h3 className="mb-3 text-lg font-semibold text-[rgb(var(--text))]">Store Reviews</h3>
              {eligibility.canReviewStore && eligibility.eligibleStoreOrderId && (
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => setReviewModal("store")}
                    className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                  >
                    Rate this store
                  </button>
                </div>
              )}
              <p className="mb-4 text-sm text-[rgb(var(--text))]">
                {storeReviews.reviews_count > 0 ? (
                  <>
                    <StarRating rating={storeReviews.avg_rating} />
                    <span className="ml-2 text-[rgb(var(--muted))]">
                      {Number(storeReviews.avg_rating).toFixed(1)} · {storeReviews.reviews_count} review{storeReviews.reviews_count === 1 ? "" : "s"}
                    </span>
                  </>
                ) : (
                  <span className="text-[rgb(var(--muted))]">No store reviews yet.</span>
                )}
              </p>
              {storeReviews.reviews_count > 0 ? (
                <ul className="space-y-4">
                  {storeReviews.latest.map((r, i) => (
                    <li
                      key={i}
                      className="border-b border-[rgb(var(--border))]/50 pb-4 last:border-0 last:pb-0"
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
                        <p className="mt-2 text-sm text-[rgb(var(--text))]">{r.comment}</p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}
        </div>
      </div>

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
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.15)] pb-[env(safe-area-inset-bottom)] sm:px-6"
          role="complementary"
          aria-label="Buy bar"
        >
          <div className="mx-auto flex max-w-4xl items-center gap-3 sm:gap-4">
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
                  className="inline-block rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--muted))]/20 px-4 py-2.5 text-sm font-medium text-[rgb(var(--muted))] cursor-not-allowed sm:px-5"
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
                  className="rounded-lg bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 sm:px-5"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
