"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type MerchantApplication = {
  id: string;
  user_id: string | null;
  store_name: string | null;
  store_slug: string | null;
  store_description: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

type PendingStore = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  verification_status: string;
  is_verified: boolean;
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

export default function AdminApprovalsPage() {
  const [tab, setTab] = useState<"applications" | "stores">("applications");
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [applications, setApplications] = useState<MerchantApplication[]>([]);
  const [stores, setStores] = useState<PendingStore[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null);
  const [reviewingStoreId, setReviewingStoreId] = useState<string | null>(null);
  const [rejectingStoreId, setRejectingStoreId] = useState<string | null>(null);
  const [noteByStoreId, setNoteByStoreId] = useState<Record<string, string>>({});
  const [noteByAppId, setNoteByAppId] = useState<Record<string, string>>({});
  const [appFilter, setAppFilter] = useState<"submitted_only" | "all">("submitted_only");

  const fetchApplications = useCallback(() => {
    return authedFetch("/api/admin/merchant-applications")
      .then((res) => {
        if (res.status === 401 || res.status === 403) return null;
        if (!res.ok) return null;
        return res.json() as Promise<{ applications: MerchantApplication[] }>;
      })
      .then((json) => {
        if (json) setApplications(json.applications ?? []);
      });
  }, []);

  const fetchStores = useCallback(() => {
    return authedFetch("/api/admin/stores/pending")
      .then((res) => {
        if (res.status === 401 || res.status === 403) return null;
        if (!res.ok) return null;
        return res.json() as Promise<{ stores: PendingStore[] }>;
      })
      .then((json) => {
        if (json) setStores(json.stores ?? []);
      });
  }, []);

  const refetch = useCallback(() => {
    setState("loading");
    Promise.all([fetchApplications(), fetchStores()]).then(() => setState("loaded"));
  }, [fetchApplications, fetchStores]);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/admin/merchant-applications")
      .then((res) => {
        if (cancelled) return;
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
        return res.json() as Promise<{ applications: MerchantApplication[] }>;
      })
      .then((json) => {
        if (cancelled) return;
        if (json) {
          setApplications(json.applications ?? []);
          return authedFetch("/api/admin/stores/pending");
        }
      })
      .then((res) => {
        if (cancelled || res === undefined) return;
        if (res.status === 401 || res.status === 403) return;
        if (!res.ok) return;
        return res.json() as Promise<{ stores: PendingStore[] }>;
      })
      .then((storesJson) => {
        if (cancelled) return;
        if (storesJson && "stores" in storesJson) {
          setStores((storesJson as { stores: PendingStore[] }).stores ?? []);
        }
        setState("loaded");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleApplicationReview = (id: string, status: "approved" | "rejected") => {
    setMessage(null);
    setReviewingAppId(id);
    const note = noteByAppId[id] ?? undefined;
    authedFetch("/api/admin/merchant-applications/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, note: note || undefined }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({
            type: "success",
            text: status === "approved" ? "Application approved." : "Application rejected.",
          });
          setNoteByAppId((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Update failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Update failed." }))
      .finally(() => setReviewingAppId(null));
  };

  const handleStoreReview = (storeId: string, status: "approved" | "rejected", note?: string) => {
    setMessage(null);
    setRejectingStoreId(null);
    setReviewingStoreId(storeId);
    authedFetch("/api/admin/stores/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId, status, note: note || undefined }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({
            type: "success",
            text: status === "approved" ? "Store approved." : "Store rejected.",
          });
          setNoteByStoreId((prev) => {
            const next = { ...prev };
            delete next[storeId];
            return next;
          });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Update failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Update failed." }))
      .finally(() => setReviewingStoreId(null));
  };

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Approvals</h1>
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
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Approvals</h1>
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
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Approvals</h1>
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Approvals
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">
          Admin
        </Link>
        <Link href="/admin/stores" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Stores
        </Link>
        <Link href="/admin/merchants" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Merchants
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Finance
        </Link>
        <Link href="/admin/verification" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Verification
        </Link>
        <Link href="/admin/email-outbox" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Email outbox
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-1 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-1">
        <button
          type="button"
          onClick={() => setTab("applications")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${
            tab === "applications"
              ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
              : "text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
          }`}
        >
          Merchant Applications
        </button>
        <button
          type="button"
          onClick={() => setTab("stores")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${
            tab === "stores"
              ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
              : "text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
          }`}
        >
          Stores
        </button>
      </div>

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

      {tab === "applications" && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-[rgb(var(--text))]">Filter:</span>
            <button
              type="button"
              onClick={() => setAppFilter("submitted_only")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                appFilter === "submitted_only"
                  ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
                  : "border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
              }`}
            >
              Submitted only
            </button>
            <button
              type="button"
              onClick={() => setAppFilter("all")}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                appFilter === "all"
                  ? "bg-[rgb(var(--primary))] text-[rgb(var(--bg))]"
                  : "border border-[rgb(var(--border))] bg-[rgb(var(--card))] text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]"
              }`}
            >
              All
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
            {(() => {
              const filtered =
                appFilter === "submitted_only"
                  ? applications.filter((a) => a.status === "submitted")
                  : applications;
              return filtered.length === 0 ? (
                <div className="p-8 text-center text-[rgb(var(--muted))]">
                  {appFilter === "submitted_only"
                    ? "No submitted applications."
                    : "No merchant applications."}
                </div>
              ) : (
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Store Name</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Slug</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Description</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">User</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Admin note</th>
                      <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                    <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">{a.store_name ?? "—"}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{a.store_slug ? `/${a.store_slug}` : "—"}</td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-[rgb(var(--muted))]" title={a.store_description ?? undefined}>
                      {a.store_description ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[rgb(var(--muted))]">
                      {a.user_id ? shortId(a.user_id) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                          a.status === "approved"
                            ? "bg-green-600/20 text-green-500"
                            : a.status === "rejected"
                              ? "bg-red-600/20 text-red-500"
                              : "bg-amber-600/20 text-amber-500"
                        }`}
                      >
                        {a.status === "approved" ? "approved" : a.status === "rejected" ? "rejected" : "submitted"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {a.created_at ? new Date(a.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {a.status === "submitted" ? (
                        <input
                          type="text"
                          placeholder="Note (optional)"
                          value={noteByAppId[a.id] ?? ""}
                          onChange={(e) =>
                            setNoteByAppId((prev) => ({ ...prev, [a.id]: e.target.value }))
                          }
                          className="w-full max-w-[180px] rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-xs text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))]"
                        />
                      ) : (
                        <span className="text-[rgb(var(--muted))]">{a.admin_note || "—"}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {a.status === "submitted" ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={!!reviewingAppId}
                            onClick={() => handleApplicationReview(a.id, "approved")}
                            className="rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                          >
                            {reviewingAppId === a.id ? "…" : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={!!reviewingAppId}
                            onClick={() => handleApplicationReview(a.id, "rejected")}
                            className="rounded-md bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                          >
                            Reject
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
              );
            })()}
          </div>
        </>
      )}

      {tab === "stores" && (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          {stores.length === 0 ? (
            <div className="p-8 text-center text-[rgb(var(--muted))]">No pending stores.</div>
          ) : (
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Name</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Slug</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Owner</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Verification</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr key={s.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                    <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">{s.name}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">/{s.slug}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[rgb(var(--muted))]">
                      {shortId(s.owner_id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {s.created_at ? new Date(s.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {s.verification_status} {s.is_verified ? "✓" : ""}
                    </td>
                    <td className="px-4 py-3">
                      {rejectingStoreId === s.id ? (
                        <div className="flex flex-col gap-2">
                          <textarea
                            placeholder="Rejection note (optional)"
                            value={noteByStoreId[s.id] ?? ""}
                            onChange={(e) =>
                              setNoteByStoreId((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                            rows={2}
                            className="w-full min-w-[200px] rounded border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-xs text-[rgb(var(--text))]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={!!reviewingStoreId}
                              onClick={() => handleStoreReview(s.id, "rejected", noteByStoreId[s.id]?.trim() || undefined)}
                              className="rounded-md bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                            >
                              {reviewingStoreId === s.id ? "…" : "Confirm reject"}
                            </button>
                            <button
                              type="button"
                              disabled={!!reviewingStoreId}
                              onClick={() => {
                                setRejectingStoreId(null);
                                setNoteByStoreId((prev) => {
                                  const next = { ...prev };
                                  delete next[s.id];
                                  return next;
                                });
                              }}
                              className="rounded-md border border-[rgb(var(--border))] px-2.5 py-1.5 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={!!reviewingStoreId || !!rejectingStoreId}
                            onClick={() => handleStoreReview(s.id, "approved")}
                            className="rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                          >
                            {reviewingStoreId === s.id ? "…" : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={!!reviewingStoreId || !!rejectingStoreId}
                            onClick={() => setRejectingStoreId(s.id)}
                            className="rounded-md bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <Link href="/admin" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        Back to Admin
      </Link>
    </div>
  );
}
