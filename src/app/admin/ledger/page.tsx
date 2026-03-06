"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type LedgerRow = {
  id: string;
  transaction_id: string | null;
  order_id: string | null;
  account_id: string;
  owner_id: string | null;
  account_type: string;
  direction: string;
  amount: number;
  currency: string;
  created_at: string;
  release_at: string | null;
};

type AdminLedgerResponse = {
  entries: LedgerRow[];
};

function shortId(id: string | null): string {
  if (!id || id.length < 8) return id ?? "—";
  return id.slice(0, 8);
}

export default function AdminLedgerPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminLedgerResponse | null>(null);
  const [accountType, setAccountType] = useState<string>("");
  const [direction, setDirection] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");

  const fetchLedger = useCallback(() => {
    const params = new URLSearchParams();
    if (accountType && ["platform", "merchant", "customer"].includes(accountType)) {
      params.set("account_type", accountType);
    }
    if (direction && ["credit", "debit"].includes(direction)) {
      params.set("direction", direction);
    }
    if (dateFrom) params.set("from", new Date(dateFrom).toISOString());
    if (dateTo) {
      const d = new Date(dateTo);
      d.setHours(23, 59, 59, 999);
      params.set("to", d.toISOString());
    }
    const qs = params.toString();
    const url = qs ? `/api/admin/ledger?${qs}` : "/api/admin/ledger";

    setState("loading");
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
        if (!res.ok) {
          setState("error");
          return null;
        }
        return res.json() as Promise<AdminLedgerResponse>;
      })
      .then((json) => {
        if (json) {
          setData(json);
          setState("loaded");
        }
      })
      .catch(() => setState("error"));
  }, [accountType, direction, dateFrom, dateTo]);

  useEffect(() => {
    fetchLedger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLedger();
  };

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Ledger</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Ledger</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Admin
          </Link>
          <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Finance
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Ledger</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Admin
          </Link>
          <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Finance
          </Link>
        </div>
      </div>
    );
  }

  const entries = data?.entries ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Ledger
      </h1>

      <div className="mb-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Filters</h2>
        <form onSubmit={handleApply} className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="account_type" className="mb-1 block text-sm text-[rgb(var(--muted))]">
              Account type
            </label>
            <select
              id="account_type"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
            >
              <option value="">All</option>
              <option value="platform">platform</option>
              <option value="merchant">merchant</option>
              <option value="customer">customer</option>
            </select>
          </div>
          <div>
            <label htmlFor="direction" className="mb-1 block text-sm text-[rgb(var(--muted))]">
              Direction
            </label>
            <select
              id="direction"
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
            >
              <option value="">All</option>
              <option value="credit">credit</option>
              <option value="debit">debit</option>
            </select>
          </div>
          <div>
            <label htmlFor="from" className="mb-1 block text-sm text-[rgb(var(--muted))]">
              From (date)
            </label>
            <input
              id="from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
            />
          </div>
          <div>
            <label htmlFor="to" className="mb-1 block text-sm text-[rgb(var(--muted))]">
              To (date)
            </label>
            <input
              id="to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2 font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
          >
            Apply filters
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        <h2 className="border-b border-[rgb(var(--border))]/60 px-4 py-3 text-lg font-semibold text-[rgb(var(--text))]">
          Ledger entries
        </h2>
        {state === "loading" ? (
          <p className="p-6 text-[rgb(var(--muted))]">Loading…</p>
        ) : entries.length === 0 ? (
          <p className="p-6 text-[rgb(var(--muted))]">No entries.</p>
        ) : (
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Account type</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Owner</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Direction</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Amount</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Order</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {row.created_at ? new Date(row.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{row.account_type}</td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(row.owner_id ?? null)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{row.direction}</td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">
                    {Number(row.amount).toFixed(2)} {row.currency}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(row.order_id ?? null)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
