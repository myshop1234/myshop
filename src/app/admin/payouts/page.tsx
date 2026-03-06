"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type PayoutRow = {
  id: string;
  merchant_id: string;
  amount: number;
  currency: string;
  status: string;
  requested_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

type AdminPayoutsResponse = {
  payouts: PayoutRow[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function AdminPayoutsPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminPayoutsResponse | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const refetchPayouts = () => {
    authedFetch("/api/admin/payouts")
      .then((res) => {
        if (res.status === 401) setState("unauthorized");
        else if (res.status === 403) setState("forbidden");
        else if (!res.ok) return null;
        return res.json() as Promise<AdminPayoutsResponse>;
      })
      .then((json) => {
        if (json) {
          setData(json);
          setState("loaded");
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/admin/payouts")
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
      .then((json: AdminPayoutsResponse | undefined) => {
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

  const handleApprove = (id: string) => {
    setMessage(null);
    setActionId(id);
    authedFetch("/api/admin/payouts/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
      .then((res) => res.json().catch(() => ({})))
      .then((body: { success?: boolean; error?: string }) => {
        if (body?.success) {
          setMessage({ type: "success", text: "Approved." });
          refetchPayouts();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Approve failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Approve failed." }))
      .finally(() => setActionId(null));
  };

  const handleReject = (id: string) => {
    setMessage(null);
    setActionId(id);
    authedFetch("/api/admin/payouts/reject", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
      .then((res) => res.json().catch(() => ({})))
      .then((body: { success?: boolean; error?: string }) => {
        if (body?.success) {
          setMessage({ type: "success", text: "Rejected." });
          refetchPayouts();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Reject failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Reject failed." }))
      .finally(() => setActionId(null));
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Payouts</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Payouts</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Payouts</h1>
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

  const payouts = data?.payouts ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Payouts
      </h1>

      {message && (
        <p
          className={`mb-4 rounded-xl border px-4 py-2 text-sm ${
            message.type === "success"
              ? "border-green-500/50 bg-green-500/10 text-green-700"
              : "border-red-500/50 bg-red-500/10 text-red-600"
          }`}
          role="status"
        >
          {message.text}
        </p>
      )}

      {payouts.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No payout requests</p>
          <Link
            href="/admin/finance"
            className="mt-6 inline-block rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
          >
            Back to Finance
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Requested at</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Merchant</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Amount</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Currency</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Action</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {p.requested_at ? new Date(p.requested_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(p.merchant_id)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">
                    {Number(p.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {p.currency ?? "USD"}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{p.status}</td>
                  <td className="px-4 py-3">
                    {p.status === "pending" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApprove(p.id)}
                          disabled={!!actionId}
                          className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                        >
                          {actionId === p.id ? "…" : "Approve"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(p.id)}
                          disabled={!!actionId}
                          className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50"
                        >
                          {actionId === p.id ? "…" : "Reject"}
                        </button>
                      </div>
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
