"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type FinanceResponse = {
  platform: { available: number; pending: number };
  merchants: { total_available: number; total_pending: number };
  payouts: { pending_count: number; approved_count: number };
};

export default function AdminFinancePage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [data, setData] = useState<FinanceResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/admin/finance")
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
      .then((json: FinanceResponse | undefined) => {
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
  }, []);

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Finance</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Finance</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Finance</h1>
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

  const platform = data?.platform ?? { available: 0, pending: 0 };
  const merchants = data?.merchants ?? { total_available: 0, total_pending: 0 };
  const payouts = data?.payouts ?? { pending_count: 0, approved_count: 0 };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Finance
      </h1>

      <div className="space-y-4">
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Platform</h2>
          <div className="flex items-center justify-between">
            <span className="text-[rgb(var(--muted))]">Available</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">
              {Number(platform.available).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[rgb(var(--border))]/60 pt-4">
            <span className="text-[rgb(var(--muted))]">Pending</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">
              {Number(platform.pending).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Merchants</h2>
          <div className="flex items-center justify-between">
            <span className="text-[rgb(var(--muted))]">Total Available</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">
              {Number(merchants.total_available).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[rgb(var(--border))]/60 pt-4">
            <span className="text-[rgb(var(--muted))]">Total Pending</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">
              {Number(merchants.total_pending).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">Payouts</h2>
          <div className="flex items-center justify-between">
            <span className="text-[rgb(var(--muted))]">Pending count</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">{payouts.pending_count}</span>
          </div>
          <div className="flex items-center justify-between border-t border-[rgb(var(--border))]/60 pt-4">
            <span className="text-[rgb(var(--muted))]">Approved count</span>
            <span className="text-xl font-bold text-[rgb(var(--text))]">{payouts.approved_count}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Admin
        </Link>
        <Link href="/admin/approvals" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Approvals
        </Link>
        <Link href="/admin/merchants" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Merchants
        </Link>
        <Link href="/admin/email-outbox" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Email outbox
        </Link>
        <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Home
        </Link>
      </div>
    </div>
  );
}
