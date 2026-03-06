"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type StoreRow = {
  id: string;
  name: string;
  slug: string;
  owner_id: string;
  verification_status: string;
  verification_requested_at: string | null;
};

type AdminVerificationResponse = {
  stores: StoreRow[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function AdminVerificationPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminVerificationResponse | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const refetch = () => {
    setState("loading");
    authedFetch("/api/admin/verification")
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
        return res.json() as Promise<AdminVerificationResponse>;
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

  const handleReview = (storeId: string, status: "approved" | "rejected") => {
    setMessage(null);
    setReviewingId(storeId);
    authedFetch("/api/admin/verification/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId, status }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: status === "approved" ? "Store approved." : "Store rejected." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Update failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Update failed." }))
      .finally(() => setReviewingId(null));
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Verification</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Admin
          </Link>
        </div>
      </div>
    );
  }

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Verification</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Verification</h1>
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

  const stores = data?.stores ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Verification
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">
          Admin
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Finance
        </Link>
        <Link href="/admin/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Orders
        </Link>
        <Link href="/admin/policy" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Policy
        </Link>
      </div>

      {message && (
        <p
          className={
            message.type === "success"
              ? "mb-4 text-sm font-medium text-green-600"
              : "mb-4 text-sm text-red-600"
          }
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}

      {stores.length === 0 ? (
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          No pending verification requests.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Store</th>
                <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Slug</th>
                <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Owner</th>
                <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Requested</th>
                <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{s.name}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">/{s.slug}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[rgb(var(--muted))]">
                    {shortId(s.owner_id)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {s.verification_requested_at
                      ? new Date(s.verification_requested_at).toLocaleString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={reviewingId === s.id}
                        onClick={() => handleReview(s.id, "approved")}
                        className="rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                      >
                        {reviewingId === s.id ? "…" : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={reviewingId === s.id}
                        onClick={() => handleReview(s.id, "rejected")}
                        className="rounded-md bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Link href="/admin" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        Back to Admin
      </Link>
    </div>
  );
}
