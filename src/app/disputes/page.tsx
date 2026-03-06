"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type DisputeRow = {
  id: string;
  order_id: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type DisputesResponse = {
  disputes: DisputeRow[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function DisputesPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error">("loading");
  const [data, setData] = useState<DisputesResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/disputes")
      .then((res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setState("unauthorized");
          return;
        }
        if (!res.ok) {
          setState("error");
          return;
        }
        return res.json();
      })
      .then((json: DisputesResponse | undefined) => {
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
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Disputes</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Disputes</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link
          href="/orders"
          className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  const disputes = data?.disputes ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[rgb(var(--border))]/60 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
          Disputes
        </h1>
        <Link
          href="/orders"
          className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          Back to orders
        </Link>
      </div>

      {disputes.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No disputes yet</p>
          <Link
            href="/orders"
            className="mt-6 inline-block rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90"
          >
            Back to orders
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Order</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Subject</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((d) => (
                <tr
                  key={d.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {d.created_at ? new Date(d.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(d.order_id)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{d.subject}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
