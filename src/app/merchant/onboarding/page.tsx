"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type Application = {
  id: string;
  status: string;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

type ApplicationResponse = {
  role: string;
  application: Application | null;
};

export default function MerchantOnboardingPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error">("loading");
  const [data, setData] = useState<ApplicationResponse | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState({ storeName: "", storeSlug: "", storeDescription: "" });

  const refetch = () => {
    setState("loading");
    authedFetch("/api/merchant/application")
      .then((res) => {
        if (res.status === 401) {
          setState("unauthorized");
          return null;
        }
        if (!res.ok) return null;
        return res.json() as Promise<ApplicationResponse>;
      })
      .then((json) => {
        if (json) {
          setData(json);
          setState("loaded");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  };

  useEffect(() => {
    refetch();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitLoading(true);
    authedFetch("/api/merchant/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeName: form.storeName.trim(),
        storeSlug: form.storeSlug.trim().toLowerCase(),
        storeDescription: form.storeDescription.trim() || undefined,
      }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Application submitted." });
          setForm({ storeName: "", storeSlug: "", storeDescription: "" });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Submit failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Submit failed." }))
      .finally(() => setSubmitLoading(false));
  };

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Onboarding</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in to apply.
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
          <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Shop
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Onboarding</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          Retry
        </button>
      </div>
    );
  }

  const role = data?.role ?? "user";
  const application = data?.application ?? null;
  const isMerchant = role === "merchant" || role === "admin";

  if (isMerchant) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
          Merchant Onboarding
        </h1>
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <p className="text-lg font-medium text-[rgb(var(--text))]">You are a merchant.</p>
          <p className="mt-2 text-sm text-[rgb(var(--muted))]">
            Manage your store and products from the dashboard.
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/merchant/store"
              className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
            >
              My Store
            </Link>
            <Link
              href="/merchant/products"
              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              Products
            </Link>
          </div>
        </div>
        <Link href="/shop" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Merchant Onboarding
      </h1>

      {application && (
        <div className="mb-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">Application status</h2>
          {application.status === "submitted" && (
            <p className="mt-2 text-sm text-[rgb(var(--muted))]">
              Your application has been submitted. We&apos;ll review it shortly.
            </p>
          )}
          {application.status === "rejected" && (
            <>
              <p className="mt-2 text-sm text-[rgb(var(--muted))]">Your application was rejected.</p>
              {application.admin_note && (
                <p className="mt-2 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2 text-sm text-[rgb(var(--text))]">
                  {application.admin_note}
                </p>
              )}
              <p className="mt-3 text-sm text-[rgb(var(--muted))]">
                You can submit a new application below.
              </p>
            </>
          )}
          {application.status === "approved" && (
            <>
              <p className="mt-2 text-sm font-medium text-green-600 dark:text-green-400">
                Your application was approved. Your store has been created.
              </p>
              <Link
                href="/merchant/store"
                className="mt-4 inline-block rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
              >
                Go to My Store
              </Link>
              <p className="mt-2 text-xs text-[rgb(var(--muted))]">
                Your store may still be pending admin approval before it goes live.
              </p>
            </>
          )}
          <p className="mt-3 text-xs text-[rgb(var(--muted))]">
            Submitted: {application.created_at ? new Date(application.created_at).toLocaleString() : "—"}
            {application.reviewed_at && (
              <> · Reviewed: {new Date(application.reviewed_at).toLocaleString()}</>
            )}
          </p>
        </div>
      )}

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

      {(!application || application.status === "rejected") && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">
            {application?.status === "rejected" ? "Resubmit application" : "Apply to become a merchant"}
          </h2>
          <div>
            <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store name</label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
              className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
              placeholder="My Store"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store slug</label>
            <input
              type="text"
              value={form.storeSlug}
              onChange={(e) =>
                setForm((f) => ({ ...f, storeSlug: e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase() }))
              }
              className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
              placeholder="my-store"
              required
            />
            <p className="mt-1 text-xs text-[rgb(var(--muted))]">
              Lowercase letters, numbers, and hyphens only. Used in your store URL.
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Description (optional)</label>
            <textarea
              value={form.storeDescription}
              onChange={(e) => setForm((f) => ({ ...f, storeDescription: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
              placeholder="Brief description of your store"
            />
          </div>
          <button
            type="submit"
            disabled={submitLoading}
            className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
          >
            {submitLoading ? "Submitting…" : "Submit application"}
          </button>
        </form>
      )}

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
        <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Account
        </Link>
      </div>
    </div>
  );
}
