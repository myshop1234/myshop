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
  const payment = searchParams.get("payment_status") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (payment) params.set("payment_status", payment);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return params.toString();
}

type OrderRow = {
  id: string;
  created_at: string;
  store_id: string;
  total_amount: number;
  currency: string;
  status: string;
  payment_status: string;
};

type AdminOrdersResponse = {
  today: {
    orders_count: number;
    gross_sales: number;
    platform_fee: number;
  };
  latest: OrderRow[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function refetchOrders(
  setState: React.Dispatch<React.SetStateAction<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">>,
  setData: React.Dispatch<React.SetStateAction<AdminOrdersResponse | null>>,
  searchParams: URLSearchParams | null
) {
  setState("loading");
  const qs = buildOrdersQuery(searchParams);
  const url = qs ? `/api/admin/orders?${qs}` : "/api/admin/orders";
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
      return res.json() as Promise<AdminOrdersResponse>;
    })
    .then((json) => {
      if (json) {
        setData(json);
        setState("loaded");
      }
    })
    .catch(() => setState("error"));
}

function AdminOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminOrdersResponse | null>(null);
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundLoading, setRefundLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string; debug?: unknown } | null>(null);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [payment, setPayment] = useState(searchParams.get("payment_status") ?? "");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [exporting, setExporting] = useState(false);

  const qs = buildOrdersQuery(searchParams);

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setStatus(searchParams.get("status") ?? "");
    setPayment(searchParams.get("payment_status") ?? "");
    setFrom(searchParams.get("from") ?? "");
    setTo(searchParams.get("to") ?? "");
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    const url = qs ? `/api/admin/orders?${qs}` : "/api/admin/orders";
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
      .then((json: AdminOrdersResponse | undefined) => {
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

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (payment) params.set("payment_status", payment);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  };

  const exportCsv = () => {
    setExporting(true);
    const exportQs = qs ? `?${qs}` : "";
    authedFetch(`/api/admin/orders/export${exportQs}`)
      .then((res) => {
        if (!res.ok) throw new Error("Export failed");
        return res.blob();
      })
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "orders-export.csv";
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch(() => setMessage({ type: "error", text: "Export failed." }))
      .finally(() => setExporting(false));
  };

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Orders</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Orders</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Admin
          </Link>
          <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Home
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Orders</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Admin
          </Link>
          <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Home
          </Link>
        </div>
      </div>
    );
  }

  const today = data?.today ?? { orders_count: 0, gross_sales: 0, platform_fee: 0 };
  const latest = data?.latest ?? [];

  const handleRefundConfirm = (orderId: string) => {
    setMessage(null);
    setRefundLoading(true);
    authedFetch("/api/admin/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, reason: refundReason || undefined }),
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          error?: string;
          debug?: unknown;
        };
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Order refunded." });
          setRefundOrderId(null);
          setRefundReason("");
          refetchOrders(setState, setData, searchParams);
        } else {
          setMessage({
            type: "error",
            text: (body?.error as string) || "Refund failed.",
            debug: body?.debug,
          });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Refund failed." }))
      .finally(() => setRefundLoading(false));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Orders
      </h1>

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
          {message.type === "error" && message.debug != null && (
            <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words text-xs text-[rgb(var(--muted))]">
              {JSON.stringify(message.debug, null, 2)}
            </pre>
          )}
        </p>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-2 text-sm font-medium text-[rgb(var(--muted))]">Orders Today</h2>
          <p className="text-2xl font-bold text-[rgb(var(--text))]">{today.orders_count}</p>
        </div>
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-2 text-sm font-medium text-[rgb(var(--muted))]">Gross Sales Today</h2>
          <p className="text-2xl font-bold text-[rgb(var(--text))]">
            {Number(today.gross_sales).toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-2 text-sm font-medium text-[rgb(var(--muted))]">Platform Fee Today</h2>
          <p className="text-2xl font-bold text-[rgb(var(--text))]">
            {Number(today.platform_fee).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
        <label htmlFor="admin-orders-q" className="sr-only">
          Search by order ID
        </label>
        <input
          id="admin-orders-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Order ID"
          className="h-9 min-w-[120px] max-w-[180px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <select
          aria-label="Status filter"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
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
          value={payment}
          onChange={(e) => setPayment(e.target.value)}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {PAYMENT_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <label htmlFor="admin-orders-from" className="sr-only">
          From date
        </label>
        <input
          id="admin-orders-from"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <label htmlFor="admin-orders-to" className="sr-only">
          To date
        </label>
        <input
          id="admin-orders-to"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <button
          type="button"
          onClick={applyFilters}
          className="h-9 rounded-md bg-[rgb(var(--primary))] px-3 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={exportCsv}
          disabled={exporting}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {exporting ? "…" : "Export CSV"}
        </button>
        <Link
          href="/admin/orders"
          className="inline-flex h-9 items-center rounded-md border border-[rgb(var(--border))] bg-transparent px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20"
        >
          Clear
        </Link>
      </div>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        <h2 className="border-b border-[rgb(var(--border))]/60 px-4 py-3 text-lg font-semibold text-[rgb(var(--text))]">
          Latest orders
        </h2>
        {latest.length === 0 ? (
          <p className="p-6 text-[rgb(var(--muted))]">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">ID</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Store</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Total</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Payment</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Action</th>
                </tr>
              </thead>
              <tbody>
                {latest.map((o) => (
                  <tr
                    key={o.id}
                    className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                  >
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(o.id)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(o.store_id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--text))]">
                      {Number(o.total_amount).toFixed(2)} {o.currency}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{o.payment_status}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {o.created_at ? new Date(o.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {o.payment_status === "paid" && refundOrderId !== o.id && (
                        <button
                          type="button"
                          onClick={() => setRefundOrderId(o.id)}
                          disabled={!!refundOrderId}
                          className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                        >
                          Refund
                        </button>
                      )}
                      {o.payment_status === "paid" && refundOrderId === o.id && (
                        <div className="flex flex-col gap-2">
                          <input
                            type="text"
                            placeholder="Reason (optional)"
                            value={refundReason}
                            onChange={(e) => setRefundReason(e.target.value)}
                            className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-sm text-[rgb(var(--text))]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleRefundConfirm(o.id)}
                              disabled={refundLoading}
                              className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                            >
                              {refundLoading ? "…" : "Confirm refund"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRefundOrderId(null);
                                setRefundReason("");
                              }}
                              disabled={refundLoading}
                              className="rounded-md border border-[rgb(var(--border))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                      {o.payment_status !== "paid" && "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Admin
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Finance
        </Link>
        <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Home
        </Link>
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10">
          <p className="text-[rgb(var(--muted))]">Loading…</p>
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
