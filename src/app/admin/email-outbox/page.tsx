"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type EmailRow = {
  id: string;
  user_id: string;
  to_email: string;
  subject: string;
  status: string;
  error: string | null;
  created_at: string;
  sent_at: string | null;
};

type StatusFilter = "all" | "pending" | "failed" | "sent";

async function postOutboxAction(
  url: string,
  id: string,
  body?: { id: string; error?: string }
): Promise<{ ok: boolean }> {
  const res = await authedFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? { id }),
  });
  return { ok: res.ok };
}

export default function AdminEmailOutboxPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [actingId, setActingId] = useState<string | null>(null);

  const fetchEmails = useCallback(() => {
    setState("loading");
    const url = filter === "all" ? "/api/admin/email-outbox" : `/api/admin/email-outbox?status=${filter}`;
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
        return res.json() as Promise<{ emails: EmailRow[] }>;
      })
      .then((json) => {
        if (json) {
          setEmails(json.emails ?? []);
          setState("loaded");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  }, [filter]);

  useEffect(() => {
    fetchEmails();
  }, [fetchEmails]);

  const runAction = useCallback(
    async (id: string, url: string, body?: { id: string; error?: string }) => {
      setActingId(id);
      try {
        const { ok } = await postOutboxAction(url, id, body);
        if (ok) {
          const now = new Date().toISOString();
          setEmails((prev) =>
            prev.map((row) => {
              if (row.id !== id) return row;
              if (url.includes("mark-sent")) {
                return { ...row, status: "sent", sent_at: now, error: null };
              }
              if (url.includes("mark-failed")) {
                return {
                  ...row,
                  status: "failed",
                  error: typeof body?.error === "string" ? body.error : "Failed manually",
                  sent_at: null,
                };
              }
              if (url.includes("retry")) {
                return { ...row, status: "pending", error: null, sent_at: null };
              }
              return row;
            })
          );
        }
      } finally {
        setActingId(null);
      }
    },
    []
  );

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Email outbox</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in
        </p>
        <Link href="/auth" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Sign in
        </Link>
      </div>
    );
  }

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Email outbox</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied. Admin only.
        </p>
        <Link href="/admin" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Admin
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Email outbox</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/admin" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Email outbox
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">
          Admin
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Finance
        </Link>
        <Link href="/admin/approvals" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Approvals
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-[rgb(var(--muted))]">Filter:</span>
        {(["all", "pending", "failed", "sent"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              filter === f
                ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
                : "border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/30"
            }`}
          >
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {emails.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No emails in outbox</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">To</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Subject</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Sent At</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Error</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {emails.map((e) => (
                <tr key={e.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {e.created_at ? new Date(e.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{e.to_email}</td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{e.subject}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">{e.status}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {e.sent_at ? new Date(e.sent_at).toLocaleString() : "—"}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-[rgb(var(--muted))]" title={e.error ?? undefined}>
                    {e.error ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {e.status === "pending" && (
                      <span className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          disabled={actingId === e.id}
                          onClick={() => runAction(e.id, "/api/admin/email-outbox/mark-sent")}
                          className="rounded bg-emerald-600/80 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          Mark sent
                        </button>
                        <button
                          type="button"
                          disabled={actingId === e.id}
                          onClick={() => runAction(e.id, "/api/admin/email-outbox/mark-failed", { id: e.id })}
                          className="rounded bg-amber-600/80 px-2 py-1 text-xs font-medium text-white hover:bg-amber-600 disabled:opacity-50"
                        >
                          Mark failed
                        </button>
                      </span>
                    )}
                    {e.status === "failed" && (
                      <span className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          disabled={actingId === e.id}
                          onClick={() => runAction(e.id, "/api/admin/email-outbox/retry")}
                          className="rounded bg-blue-600/80 px-2 py-1 text-xs font-medium text-white hover:bg-blue-600 disabled:opacity-50"
                        >
                          Retry
                        </button>
                        <button
                          type="button"
                          disabled={actingId === e.id}
                          onClick={() => runAction(e.id, "/api/admin/email-outbox/mark-sent")}
                          className="rounded bg-emerald-600/80 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          Mark sent
                        </button>
                      </span>
                    )}
                    {e.status === "sent" && <span className="text-[rgb(var(--muted))]">—</span>}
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
