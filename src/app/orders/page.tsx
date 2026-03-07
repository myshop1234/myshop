"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";

type OrderRow = {
  id: string;
  created_at: string;
  total_amount: number;
  currency: string;
  status: string;
  payment_status: string;
  store_id: string;
};

type OrdersResponse = {
  orders: OrderRow[];
};

type ReviewRow = { id: string; order_id: string };
type ReviewsResponse = { reviews: ReviewRow[] };

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function OrdersPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error">("loading");
  const [data, setData] = useState<OrdersResponse | null>(null);
  const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
  const [disputeSubject, setDisputeSubject] = useState("");
  const [disputeMessage, setDisputeMessage] = useState("");
  const [disputeLoading, setDisputeLoading] = useState(false);
  const [disputeToast, setDisputeToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<Set<string>>(new Set());
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    Promise.all([authedFetch("/api/orders"), authedFetch("/api/reviews")])
      .then(([ordersRes, reviewsRes]) => {
        if (cancelled) return;
        if (ordersRes.status === 401 || reviewsRes.status === 401) {
          setState("unauthorized");
          return null;
        }
        if (!ordersRes.ok) {
          setState("error");
          return null;
        }
        return Promise.all([
          ordersRes.json() as Promise<OrdersResponse>,
          reviewsRes.ok ? (reviewsRes.json() as Promise<ReviewsResponse>) : Promise.resolve({ reviews: [] }),
        ]);
      })
      .then((result) => {
        if (cancelled || result == null) return;
        const [ordersJson, reviewsJson] = result;
        setData(ordersJson);
        setReviewedOrderIds(new Set((reviewsJson.reviews ?? []).map((r) => r.order_id)));
        setState("loaded");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Orders</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
          <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Back to shop
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Orders</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link
          href="/shop"
          className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const orders = data?.orders ?? [];

  const handleDisputeSubmit = (orderId: string) => {
    if (!disputeSubject.trim() || !disputeMessage.trim()) return;
    setDisputeToast(null);
    setDisputeLoading(true);
    authedFetch("/api/disputes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        subject: disputeSubject.trim(),
        message: disputeMessage.trim(),
      }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setDisputeToast({ type: "success", text: "Dispute opened." });
          setDisputeOrderId(null);
          setDisputeSubject("");
          setDisputeMessage("");
        } else {
          setDisputeToast({ type: "error", text: (body?.error as string) || "Failed to open dispute." });
        }
      })
      .catch(() => setDisputeToast({ type: "error", text: "Failed to open dispute." }))
      .finally(() => setDisputeLoading(false));
  };

  const handleReviewSubmit = (orderId: string) => {
    setReviewLoading(true);
    authedFetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setReviewedOrderIds((prev) => new Set(prev).add(orderId));
          setReviewOrderId(null);
          setReviewComment("");
          setReviewRating(5);
        } else {
          setDisputeToast({ type: "error", text: (body?.error as string) || "Failed to submit review." });
        }
      })
      .catch(() => setDisputeToast({ type: "error", text: "Failed to submit review." }))
      .finally(() => setReviewLoading(false));
  };

  return (
    <div className="mx-auto max-w-4xl min-w-0 px-3 py-4 sm:px-4 sm:py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[rgb(var(--border))]/60 pb-3 sm:mb-6 sm:pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-3xl">
          Orders
        </h1>
        <Link
          href="/disputes"
          className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          My disputes
        </Link>
      </div>

      {disputeToast && (
        <p
          className={`mb-4 rounded-xl border px-4 py-2 text-sm ${
            disputeToast.type === "success"
              ? "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400"
              : "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
          role="status"
        >
          {disputeToast.text}
        </p>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 text-center shadow-sm sm:p-12">
          <p className="text-[rgb(var(--muted))]">No orders yet</p>
          <Link
            href="/shop"
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90 sm:mt-6"
          >
            Back to shop
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile: order cards — readable and tappable */}
          <div className="space-y-3 md:hidden">
            {orders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${encodeURIComponent(o.id)}`}
                className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm transition active:scale-[0.99] hover:border-[rgb(var(--border))]/80"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-medium text-[rgb(var(--primary))]">
                    {shortId(o.id)}
                  </span>
                  <span className="text-lg font-bold text-[rgb(var(--text))]">
                    {Number(o.total_amount).toFixed(2)} {o.currency}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[rgb(var(--muted))]">
                  {o.created_at ? new Date(o.created_at).toLocaleString() : "—"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full border border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/50 px-2.5 py-1 text-xs font-medium text-[rgb(var(--text))]">
                    {o.payment_status}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/50 px-2.5 py-1 text-xs font-medium text-[rgb(var(--text))]">
                    {o.status}
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[rgb(var(--primary))]">View order →</p>
              </Link>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm md:block">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Order</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Store</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Total</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Payment</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Action</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Review</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <Fragment key={o.id}>
                  <tr
                    className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                  >
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {o.created_at ? new Date(o.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      <Link
                        href={`/orders/${encodeURIComponent(o.id)}`}
                        className="text-[rgb(var(--primary))] hover:underline"
                      >
                        {shortId(o.id)}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(o.store_id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--text))]">
                      {Number(o.total_amount).toFixed(2)} {o.currency}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{o.payment_status}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{o.status}</td>
                    <td className="px-4 py-3">
                      {disputeOrderId !== o.id && (
                        <button
                          type="button"
                          onClick={() => setDisputeOrderId(o.id)}
                          disabled={!!disputeOrderId}
                          className="min-h-[44px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                        >
                          Open dispute
                        </button>
                      )}
                      {disputeOrderId === o.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setDisputeOrderId(null);
                            setDisputeSubject("");
                            setDisputeMessage("");
                          }}
                          className="text-sm text-[rgb(var(--muted))] hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {reviewedOrderIds.has(o.id) ? (
                        <span className="text-sm text-[rgb(var(--muted))]">Reviewed</span>
                      ) : reviewOrderId === o.id ? (
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-medium text-[rgb(var(--muted))]">Rating</label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="min-h-[44px] rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-base text-[rgb(var(--text))]"
                          >
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                          <label className="text-xs font-medium text-[rgb(var(--muted))]">Comment (optional)</label>
                          <textarea
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Optional comment"
                            rows={2}
                            className="rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-sm text-[rgb(var(--text))]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleReviewSubmit(o.id)}
                              disabled={reviewLoading}
                              className="min-h-[44px] rounded bg-[rgb(var(--primary))] px-3 py-2 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                            >
                              {reviewLoading ? "…" : "Submit"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewOrderId(null);
                                setReviewComment("");
                                setReviewRating(5);
                              }}
                              disabled={reviewLoading}
                              className="rounded border border-[rgb(var(--border))] px-2.5 py-1 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : o.status === "completed" ? (
                        <button
                          type="button"
                          onClick={() => setReviewOrderId(o.id)}
                          className="rounded border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-2.5 py-1 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                        >
                          Rate
                        </button>
                      ) : (
                        <span className="text-[rgb(var(--muted))]">—</span>
                      )}
                    </td>
                  </tr>
                  {disputeOrderId === o.id && (
                    <tr className="border-b border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/30">
                      <td colSpan={8} className="px-4 py-3">
                        <div className="flex flex-col gap-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4">
                          <label className="text-sm font-medium text-[rgb(var(--text))]">
                            Subject
                          </label>
                          <input
                            type="text"
                            value={disputeSubject}
                            onChange={(e) => setDisputeSubject(e.target.value)}
                            placeholder="Short subject"
                            className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-sm text-[rgb(var(--text))]"
                          />
                          <label className="text-sm font-medium text-[rgb(var(--text))]">
                            Message
                          </label>
                          <textarea
                            value={disputeMessage}
                            onChange={(e) => setDisputeMessage(e.target.value)}
                            placeholder="Describe the issue"
                            rows={3}
                            className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-sm text-[rgb(var(--text))]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleDisputeSubmit(o.id)}
                              disabled={disputeLoading || !disputeSubject.trim() || !disputeMessage.trim()}
                              className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                            >
                              {disputeLoading ? "…" : "Submit"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDisputeOrderId(null);
                                setDisputeSubject("");
                                setDisputeMessage("");
                              }}
                              disabled={disputeLoading}
                              className="rounded-md border border-[rgb(var(--border))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}
    </div>
  );
}
