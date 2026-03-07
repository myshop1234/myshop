"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type OrderDetail = {
  id: string;
  store_id: string;
  created_at: string;
  status: string;
  payment_status: string;
  total_amount: number;
  currency: string;
  fulfillment_note: string | null;
  fulfilled_at: string | null;
  payment_method: string | null;
  payment_reference: string | null;
  paid_at: string | null;
  store: { id: string; slug: string | null; name: string | null };
  items: {
    id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    product_name?: string;
    line_total: number;
  }[];
};

type StoreReview = { rating: number; comment: string | null; created_at: string };
type ProductReview = { productId: string; rating: number; comment: string | null; created_at: string };
type OrderReviews = { storeReview: StoreReview | null; productReviews: ProductReview[] };

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function canReviewOrder(order: OrderDetail): boolean {
  return order.status === "completed" && order.payment_status !== "refunded";
}

function StoreReviewForm({
  onSubmit,
  submitting,
  error,
}: {
  onSubmit: (rating: number, comment: string) => void;
  submitting: boolean;
  error: string | null;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-[rgb(var(--muted))]">Rating:</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={`h-11 w-11 min-h-[44px] min-w-[44px] rounded-lg border text-sm font-medium transition ${
              rating === n
                ? "border-[rgb(var(--primary))] bg-[rgb(var(--primary))]/20 text-[rgb(var(--primary))]"
                : "border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/30"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div>
        <label htmlFor="store-review-comment" className="mb-1 block text-sm font-medium text-[rgb(var(--muted))]">
          Comment (optional)
        </label>
        <textarea
          id="store-review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          className="min-h-[44px] w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2.5 text-base text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--primary))]/50 sm:text-sm"
          placeholder="Your experience…"
        />
      </div>
      {error && (
        <p className="text-sm text-red-500 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={submitting || rating === null}
        onClick={() => rating !== null && onSubmit(rating, comment)}
        className="min-h-[44px] rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit review"}
      </button>
    </div>
  );
}

function ProductReviewForm({
  onSubmit,
  submitting,
  error,
}: {
  onSubmit: (rating: number, comment: string) => void;
  submitting: boolean;
  error: string | null;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-[rgb(var(--muted))]">Rating:</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={`h-10 w-10 min-h-[44px] min-w-[44px] rounded-md border text-sm font-medium transition sm:h-8 sm:min-h-0 sm:min-w-0 sm:w-8 sm:text-xs ${
              rating === n
                ? "border-[rgb(var(--primary))] bg-[rgb(var(--primary))]/20 text-[rgb(var(--primary))]"
                : "border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/30"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        className="min-h-[44px] w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2.5 text-base text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--primary))]/50 sm:text-sm"
        placeholder="Comment (optional)"
      />
      {error && (
        <p className="text-sm text-red-500 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={submitting || rating === null}
        onClick={() => rating !== null && onSubmit(rating, comment)}
        className="min-h-[44px] rounded-lg bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? "…" : "Submit"}
      </button>
    </div>
  );
}

export default function OrderDetailPage() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : "";
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error" | "not_found">("loading");
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [reviews, setReviews] = useState<OrderReviews | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [storeReviewSubmitting, setStoreReviewSubmitting] = useState(false);
  const [storeReviewError, setStoreReviewError] = useState<string | null>(null);
  const [productReviewSubmitting, setProductReviewSubmitting] = useState<Record<string, boolean>>({});
  const [productReviewError, setProductReviewError] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) {
      setState("error");
      return;
    }
    let cancelled = false;
    setState("loading");
    authedFetch(`/api/orders/${encodeURIComponent(id)}`)
      .then((res) => {
        if (cancelled) return null;
        if (res.status === 401) {
          setState("unauthorized");
          return null;
        }
        if (res.status === 404) {
          setState("not_found");
          return null;
        }
        if (!res.ok) {
          setState("error");
          return null;
        }
        return res.json() as Promise<OrderDetail>;
      })
      .then((data) => {
        if (cancelled) return;
        if (data) {
          setOrder(data);
          setState("loaded");
        }
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!id || !order || !canReviewOrder(order)) return;
    let cancelled = false;
    setReviewsLoading(true);
    authedFetch(`/api/orders/${encodeURIComponent(id)}/reviews`)
      .then((res) => {
        if (cancelled) return null;
        if (!res.ok) return null;
        return res.json() as Promise<OrderReviews>;
      })
      .then((data) => {
        if (cancelled) return;
        if (data) setReviews(data);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, order?.id, order?.status, order?.payment_status]);

  const refetchReviews = useCallback(() => {
    if (!id) return;
    authedFetch(`/api/orders/${encodeURIComponent(id)}/reviews`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: OrderReviews | null) => {
        if (data) setReviews(data);
      })
      .catch(() => {});
  }, [id]);

  const submitStoreReview = useCallback(
    async (rating: number, comment: string) => {
      if (!order) return;
      setStoreReviewError(null);
      setStoreReviewSubmitting(true);
      try {
        const res = await authedFetch("/api/reviews/store", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: order.id,
            storeId: order.store_id,
            rating,
            comment: comment.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({})) as { error?: string };
        if (res.ok) {
          refetchReviews();
        } else {
          setStoreReviewError(data?.error ?? "Failed to submit review");
        }
      } catch {
        setStoreReviewError("Failed to submit review");
      } finally {
        setStoreReviewSubmitting(false);
      }
    },
    [order, refetchReviews]
  );

  const submitProductReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      if (!order) return;
      setProductReviewError((prev) => ({ ...prev, [productId]: "" }));
      setProductReviewSubmitting((prev) => ({ ...prev, [productId]: true }));
      try {
        const res = await authedFetch("/api/reviews/product", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: order.id,
            productId,
            rating,
            comment: comment.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({})) as { error?: string };
        if (res.ok) {
          refetchReviews();
        } else {
          setProductReviewError((prev) => ({ ...prev, [productId]: data?.error ?? "Failed to submit review" }));
        }
      } catch {
        setProductReviewError((prev) => ({ ...prev, [productId]: "Failed to submit review" }));
      } finally {
        setProductReviewSubmitting((prev) => ({ ...prev, [productId]: false }));
      }
    },
    [order, refetchReviews]
  );

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Order</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in to view this order.
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
          <Link href="/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            My orders
          </Link>
        </div>
      </div>
    );
  }

  if (state === "not_found" || state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Order</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {state === "not_found" ? "Order not found." : "Something went wrong. Try again later."}
        </p>
        <Link href="/orders" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="mx-auto max-w-4xl min-w-0 px-3 py-4 sm:px-4 sm:py-10">
      <div className="mb-4 flex flex-wrap items-center gap-4 sm:mb-6">
        <Link href="/orders" className="min-h-[44px] inline-flex items-center text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          ← Orders
        </Link>
      </div>

      <h1 className="mb-3 text-lg font-bold tracking-tight text-[rgb(var(--text))] break-all sm:mb-4 sm:text-2xl">
        Order #{shortId(order.id)}
      </h1>

      {/* Status badges — clear on mobile */}
      <div className="mb-3 flex flex-wrap gap-2 sm:mb-4">
        <span className="inline-flex items-center rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-xs font-medium text-[rgb(var(--text))]">
          Payment: {order.payment_status}
        </span>
        <span className="inline-flex items-center rounded-full border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-xs font-medium text-[rgb(var(--text))]">
          Status: {order.status}
        </span>
      </div>

      {/* Meta section */}
      <div className="mb-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:mb-6 sm:p-6">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-[rgb(var(--muted))]">Created</dt>
            <dd className="text-[rgb(var(--text))]">
              {order.created_at ? new Date(order.created_at).toLocaleString() : "—"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[rgb(var(--muted))]">Total</dt>
            <dd className="font-medium text-[rgb(var(--text))]">
              {order.total_amount.toFixed(2)} {order.currency}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[rgb(var(--muted))]">Store</dt>
            <dd className="text-[rgb(var(--text))]">
              {order.store.slug ? (
                <Link
                  href={`/store/${encodeURIComponent(order.store.slug)}`}
                  className="text-[rgb(var(--primary))] hover:underline"
                >
                  {order.store.name ?? order.store.slug}
                </Link>
              ) : (
                order.store.name ?? shortId(order.store_id)
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* Items — mobile: cards; desktop: table */}
      <div className="mb-4 sm:mb-6">
        {(!order.items || order.items.length === 0) ? (
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-center text-[rgb(var(--muted))] sm:p-8">
            No items found for this order
          </div>
        ) : (
          <>
            <div className="space-y-2 md:hidden">
              {(order.items ?? []).map((item) => {
                const lineTotal = typeof item.line_total === "number" ? item.line_total : item.quantity * Number(item.unit_price);
                const name = (item.product_name && item.product_name.trim()) ? item.product_name : shortId(item.product_id);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[rgb(var(--border))]/60 bg-[rgb(var(--card))] p-3"
                  >
                    <p className="font-medium text-[rgb(var(--text))] text-sm">{name}</p>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[rgb(var(--muted))]">
                      <span>Qty: {item.quantity} × {Number(item.unit_price).toFixed(2)} {order.currency}</span>
                      <span className="font-semibold text-[rgb(var(--text))]">{lineTotal.toFixed(2)} {order.currency}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm md:block">
              <table className="w-full min-w-[400px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                    <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Product</th>
                    <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Qty</th>
                    <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Unit price</th>
                    <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Row total</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.items ?? []).map((item) => (
                    <tr key={item.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                      <td className="px-4 py-3 text-[rgb(var(--text))]">
                        {(item.product_name && item.product_name.trim()) ? item.product_name : shortId(item.product_id)}
                      </td>
                      <td className="px-4 py-3 text-[rgb(var(--muted))]">{item.quantity}</td>
                      <td className="px-4 py-3 text-[rgb(var(--muted))]">
                        {Number(item.unit_price).toFixed(2)} {order.currency}
                      </td>
                      <td className="px-4 py-3 text-[rgb(var(--text))]">
                        {(typeof item.line_total === "number" ? item.line_total : item.quantity * Number(item.unit_price)).toFixed(2)} {order.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Fulfillment note block (if exists) */}
      {order.fulfillment_note && (
        <div className="mb-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold text-[rgb(var(--text))]">Fulfillment note</h2>
          <p className="text-sm text-[rgb(var(--text))]">{order.fulfillment_note}</p>
        </div>
      )}

      {/* Reviews: only when order is completed and not refunded. Always show BOTH sections. */}
      {canReviewOrder(order) && (
        <div className="mb-4 space-y-4 sm:mb-6 sm:space-y-6">
          {/* 1) Store Review – one form for the store of this order */}
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:p-6">
            <h2 className="mb-3 text-lg font-semibold text-[rgb(var(--text))]">Review store</h2>
            {reviewsLoading ? (
              <p className="text-sm text-[rgb(var(--muted))]">Loading…</p>
            ) : reviews?.storeReview ? (
              <div className="text-sm text-[rgb(var(--text))]">
                <p className="flex items-center gap-2">
                  <span className="font-medium">Rating:</span>
                  <span className="text-amber-500">{reviews.storeReview.rating}/5</span>
                </p>
                {reviews.storeReview.comment && (
                  <p className="mt-2 text-[rgb(var(--muted))]">{reviews.storeReview.comment}</p>
                )}
              </div>
            ) : (
              <StoreReviewForm
                onSubmit={submitStoreReview}
                submitting={storeReviewSubmitting}
                error={storeReviewError}
              />
            )}
          </div>

          {/* 2) Product Review – one form per product in the order */}
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Review products</h2>
            {reviewsLoading ? (
              <p className="text-sm text-[rgb(var(--muted))]">Loading…</p>
            ) : !order.items || order.items.length === 0 ? (
              <p className="text-sm text-[rgb(var(--muted))]">No products in this order to review.</p>
            ) : (
              <ul className="space-y-4">
                {(() => {
                  const seen = new Set<string>();
                  return (order.items ?? []).map((item) => {
                    if (seen.has(item.product_id)) return null;
                    seen.add(item.product_id);
                    const productReview = reviews?.productReviews?.find(
                      (r) => r.productId === item.product_id
                    );
                    const productName =
                      (item.product_name && item.product_name.trim()) || shortId(item.product_id);
                    return (
                      <li
                        key={item.product_id}
                        className="border-b border-[rgb(var(--border))]/50 pb-4 last:border-b-0 last:pb-0"
                      >
                        <p className="mb-2 font-medium text-[rgb(var(--text))]">{productName}</p>
                        {productReview ? (
                          <div className="text-sm text-[rgb(var(--text))]">
                            <p className="flex items-center gap-2">
                              <span className="text-[rgb(var(--muted))]">Rating:</span>
                              <span className="text-amber-500">{productReview.rating}/5</span>
                            </p>
                            {productReview.comment && (
                              <p className="mt-1 text-[rgb(var(--muted))]">{productReview.comment}</p>
                            )}
                          </div>
                        ) : (
                          <ProductReviewForm
                            onSubmit={(rating, comment) =>
                              submitProductReview(item.product_id, rating, comment)
                            }
                            submitting={productReviewSubmitting[item.product_id] ?? false}
                            error={productReviewError[item.product_id] ?? null}
                          />
                        )}
                      </li>
                    );
                  });
                })()}
                </ul>
              )}
          </div>
        </div>
      )}

      <Link
        href="/orders"
        className="mt-6 flex min-h-[44px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] text-sm font-medium text-[rgb(var(--primary))] transition hover:bg-[rgb(var(--border))]/10 sm:mt-8 sm:inline-flex sm:min-h-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:hover:underline"
      >
        ← Back to orders
      </Link>
    </div>
  );
}
