"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const PAYMENT_OPTIONS = [
  { value: "", label: "All payments" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
] as const;

function buildOrdersQuery(searchParams: URLSearchParams | null): string {
  if (!searchParams) return "";
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status") ?? "";
  const payment = searchParams.get("payment") ?? "";
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (payment) params.set("payment", payment);
  return params.toString();
}

type MerchantOrder = {
  id: string;
  store_id: string;
  storeSlug: string | null;
  total_amount: number;
  currency: string;
  status: string;
  payment_status: string;
  created_at: string;
  buyer_id?: string;
  parent_order_id?: string | null;
  fulfillment_note: string | null;
  fulfilled_at: string | null;
};

type MerchantOrdersResponse = {
  stores: { id: string; slug: string }[];
  orders: MerchantOrder[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function refetchOrders(
  setState: React.Dispatch<React.SetStateAction<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">>,
  setData: React.Dispatch<React.SetStateAction<MerchantOrdersResponse | null>>,
  searchParams: URLSearchParams | null
) {
  setState("loading");
  const qs = buildOrdersQuery(searchParams);
  const url = qs ? `/api/merchant/orders?${qs}` : "/api/merchant/orders";
  authedFetch(url)
    .then((res) => {
      if (res.status === 401) {
        setState("unauthorized");
        return null;
      }
      if (res.status === 403) {
        setState("forbidden");
        return null;
      }
      if (!res.ok) return null;
      return res.json() as Promise<MerchantOrdersResponse>;
    })
    .then((json) => {
      if (json) {
        setData(json);
        setState("loaded");
      }
    })
    .catch(() => setState("error"));
}

function MerchantOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [data, setData] = useState<MerchantOrdersResponse | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [noteByOrderId, setNoteByOrderId] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [searchDraft, setSearchDraft] = useState(searchParams.get("q") ?? "");

  useEffect(() => {
    setSearchDraft(searchParams.get("q") ?? "");
  }, [searchParams]);

  const qs = buildOrdersQuery(searchParams);

  const buildOrdersPageUrl = (overrides: { q?: string; status?: string; payment?: string } = {}) => {
    const params = new URLSearchParams();
    const q = overrides.q ?? searchParams.get("q") ?? "";
    const status = overrides.status ?? searchParams.get("status") ?? "";
    const payment = overrides.payment ?? searchParams.get("payment") ?? "";
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (payment) params.set("payment", payment);
    const qs = params.toString();
    return qs ? `/merchant/orders?${qs}` : "/merchant/orders";
  };

  const applySearch = () => {
    router.push(buildOrdersPageUrl({ q: searchDraft }));
  };

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    const url = qs ? `/api/merchant/orders?${qs}` : "/api/merchant/orders";
    authedFetch(url)
      .then((res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setState("unauthorized");
          return;
        }
        if (res.status === 403) {
          setState("forbidden");
          return;
        }
        if (!res.ok) {
          setState("error");
          return;
        }
        return res.json();
      })
      .then((json: MerchantOrdersResponse | undefined) => {
        if (cancelled || json === undefined) return;
        setData(json);
        setState("loaded");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [qs]);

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Orders</h1>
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

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Orders</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied. Merchant or admin only.
        </p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Orders</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const orders = data?.orders ?? [];

  const handleMarkCompleted = (orderId: string, note?: string) => {
    setMessage(null);
    setCompletingId(orderId);
    authedFetch("/api/merchant/orders/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, note: note?.trim() || undefined }),
    })
      .then((res) => res.json().catch(() => ({})))
      .then((body: { success?: boolean; error?: string }) => {
        if (body?.success) {
          setMessage({ type: "success", text: "Order marked completed." });
          setNoteByOrderId((prev) => {
            const next = { ...prev };
            delete next[orderId];
            return next;
          });
          refetchOrders(setState, setData, searchParams);
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Failed to complete." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Failed to complete." }))
      .finally(() => setCompletingId(null));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Merchant Orders
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/merchant/store" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          My Store
        </Link>
        <Link href="/merchant/products" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Products
        </Link>
        <Link href="/merchant/balance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Balance
        </Link>
        <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
      </div>

      {message && (
        <p
          className={`mb-4 rounded-xl border px-4 py-2 text-sm ${
            message.type === "success"
              ? "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400"
              : "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
        <label htmlFor="merchant-orders-q" className="sr-only">
          Search by order ID
        </label>
        <input
          id="merchant-orders-q"
          type="search"
          value={searchDraft}
          onChange={(e) => setSearchDraft(e.target.value)}
          onBlur={applySearch}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              applySearch();
            }
          }}
          placeholder="Order ID"
          className="h-9 min-w-[140px] flex-1 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <select
          aria-label="Status filter"
          value={searchParams.get("status") ?? ""}
          onChange={(e) => router.push(buildOrdersPageUrl({ status: e.target.value }))}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Payment filter"
          value={searchParams.get("payment") ?? ""}
          onChange={(e) => router.push(buildOrdersPageUrl({ payment: e.target.value }))}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {PAYMENT_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <Link
          href="/merchant/orders"
          className="inline-flex h-9 items-center rounded-md border border-[rgb(var(--border))] bg-transparent px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20"
        >
          Clear
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No orders yet</p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
          >
            Back to shop
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Order</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Store</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Total</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Payment</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {o.created_at ? new Date(o.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">{shortId(o.id)}</td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {o.storeSlug ?? shortId(o.store_id)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">
                    {Number(o.total_amount ?? 0).toFixed(2)} {o.currency ?? ""}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{o.payment_status}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {o.status}
                    {o.status === "completed" && o.fulfillment_note && (
                      <span className="ml-1 block text-xs text-[rgb(var(--muted))]">
                        Note: {o.fulfillment_note}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {o.payment_status === "paid" && o.status === "processing" ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          placeholder="Fulfillment note (optional)"
                          value={noteByOrderId[o.id] ?? ""}
                          onChange={(e) =>
                            setNoteByOrderId((prev) => ({ ...prev, [o.id]: e.target.value }))
                          }
                          rows={2}
                          className="w-full min-w-[140px] rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-xs text-[rgb(var(--text))]"
                        />
                        <button
                          type="button"
                          onClick={() => handleMarkCompleted(o.id, noteByOrderId[o.id])}
                          disabled={!!completingId}
                          className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                        >
                          {completingId === o.id ? "…" : "Complete Order"}
                        </button>
                      </div>
                    ) : o.payment_status !== "paid" || o.status === "pending" ? (
                      <span className="text-xs text-[rgb(var(--muted))]">Awaiting payment</span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function MerchantOrdersPage() {
  return (
    <Suspense fallback={
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    }>
      <MerchantOrdersContent />
    </Suspense>
  );
}
