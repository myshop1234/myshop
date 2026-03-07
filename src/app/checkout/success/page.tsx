"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const parentOrderId = searchParams.get("parentOrderId")?.trim() ?? null;

  const [payLoading, setPayLoading] = useState(false);
  const [paySuccess, setPaySuccess] = useState(false);
  const [alreadyPaid, setAlreadyPaid] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [payDebug, setPayDebug] = useState<unknown>(null);

  async function handlePay() {
    if (!parentOrderId) return;
    setPayError(null);
    setPayDebug(null);
    setPayLoading(true);
    try {
      const res = await authedFetch("/api/pay/parent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentOrderId }),
      });
      const text = await res.text();
      let data: { error?: string; debug?: unknown; success?: boolean; alreadyPaid?: boolean } | null = null;
      if (text) {
        try {
          data = JSON.parse(text) as { error?: string; debug?: unknown; success?: boolean; alreadyPaid?: boolean };
        } catch {
          data = null;
        }
      }
      if (res.ok && data?.success) {
        setPaySuccess(true);
        if (data?.alreadyPaid) {
          setAlreadyPaid(true);
        }
      } else {
        setPayError(`Pay failed (${res.status}) - ${data?.error ?? "Unknown"}`);
        setPayDebug(data?.debug ?? null);
      }
    } catch {
      setPayError("Pay failed");
    } finally {
      setPayLoading(false);
    }
  }

  if (!parentOrderId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Checkout</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Missing order. Please start from your cart.
        </p>
        <Link
          href="/cart"
          className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          Back to cart
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl min-w-0 px-4 py-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Link href="/cart" className="min-h-[44px] inline-flex items-center text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          ← Cart
        </Link>
      </div>

      <h1 className="mb-6 text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-2xl">
        Complete payment
      </h1>

      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--text))] shadow-sm"
      >
        <p className="font-semibold">Order created successfully.</p>
        <p className="mt-2 text-sm text-[rgb(var(--muted))]">
          Parent order ID: <code className="break-all">{parentOrderId}</code>
        </p>

        {!paySuccess && !alreadyPaid && (
          <button
            type="button"
            onClick={handlePay}
            disabled={payLoading}
            className="mt-4 w-full min-h-[48px] rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
          >
            {payLoading ? "…" : "Pay now"}
          </button>
        )}

        {paySuccess && !alreadyPaid && (
          <p className="mt-4 font-medium text-green-600" role="status">
            Payment successful
          </p>
        )}

        {(paySuccess || alreadyPaid) && (
          <Link
            href="/orders"
            className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
          >
            View orders
          </Link>
        )}

        {alreadyPaid && !paySuccess && (
          <p className="mt-2 text-sm text-[rgb(var(--muted))]" role="status">
            This order was already paid.
          </p>
        )}

        {payError && (
          <>
            <p className="mt-4 text-sm text-red-600" role="alert">
              {payError}
            </p>
            {payDebug != null && (
              <pre className="mt-2 text-xs text-[rgb(var(--muted))] overflow-auto whitespace-pre-wrap break-words">
                {JSON.stringify(payDebug, null, 2)}
              </pre>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-10">
          <p className="text-[rgb(var(--muted))]">Loading…</p>
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
