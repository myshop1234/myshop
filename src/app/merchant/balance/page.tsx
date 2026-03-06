"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type BalanceResponse = {
  available: number;
  pending: number;
  currency: string;
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function MerchantBalancePage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [data, setData] = useState<BalanceResponse | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutSuccess, setPayoutSuccess] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const fetchBalance = () => {
    return authedFetch("/api/merchant/balance")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: BalanceResponse | null) => {
        if (json) setData(json);
      })
      .catch(() => {});
  };

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/merchant/balance")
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
      .then((json: BalanceResponse | undefined) => {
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Balance</h1>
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
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Balance</h1>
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
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Balance</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const currency = data?.currency ?? "USD";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Merchant Balance
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/merchant/store" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          My Store
        </Link>
        <Link href="/merchant/products" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Products
        </Link>
        <Link href="/merchant/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Orders
        </Link>
        <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
      </div>

      <div className="space-y-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[rgb(var(--muted))]">Available balance</span>
          <span className="text-xl font-bold text-[rgb(var(--text))]">
            {Number(data?.available ?? 0).toFixed(2)} {currency}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[rgb(var(--border))]/60 pt-4">
          <span className="text-[rgb(var(--muted))]">Pending balance</span>
          <span className="text-xl font-bold text-[rgb(var(--text))]">
            {Number(data?.pending ?? 0).toFixed(2)} {currency}
          </span>
        </div>
        <p className="pt-2 text-sm text-[rgb(var(--muted))]">
          Currency: {currency}
        </p>
      </div>

      <form
        className="mt-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          setPayoutError(null);
          setPayoutSuccess(null);
          const num = Number(payoutAmount);
          if (!Number.isFinite(num) || num <= 0) {
            setPayoutError("Enter a valid positive amount");
            return;
          }
          setPayoutLoading(true);
          try {
            const res = await authedFetch("/api/merchant/payouts/request", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ amount: num, currency: "USD" }),
            });
            const json = await res.json().catch(() => ({}));
            if (res.ok && json?.success && json?.payoutRequestId) {
              setPayoutSuccess(shortId(json.payoutRequestId));
              setPayoutAmount("");
              fetchBalance();
            } else {
              setPayoutError((json?.error as string) || "Request failed");
            }
          } catch {
            setPayoutError("Request failed");
          } finally {
            setPayoutLoading(false);
          }
        }}
      >
        <label htmlFor="payout-amount" className="mb-2 block text-sm font-medium text-[rgb(var(--text))]">
          Amount
        </label>
        <input
          id="payout-amount"
          type="number"
          min="0.01"
          step="any"
          placeholder="0.00"
          value={payoutAmount}
          onChange={(e) => setPayoutAmount(e.target.value)}
          disabled={payoutLoading}
          className="mb-4 w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2.5 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={payoutLoading}
          className="rounded-md bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
        >
          {payoutLoading ? "…" : "Request Payout"}
        </button>
        {payoutSuccess && (
          <p className="mt-3 text-sm font-medium text-green-600" role="status">
            Payout request submitted. ID: {payoutSuccess}
          </p>
        )}
        {payoutError && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {payoutError}
          </p>
        )}
      </form>

      <Link
        href="/shop"
        className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
      >
        Back to shop
      </Link>
    </div>
  );
}
