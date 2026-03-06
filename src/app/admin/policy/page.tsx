"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type KeywordRow = {
  id: string;
  keyword: string;
  created_at: string;
};

type AdminProhibitedResponse = {
  keywords: KeywordRow[];
};

export default function AdminPolicyPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminProhibitedResponse | null>(null);
  const [newKeyword, setNewKeyword] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const refetch = () => {
    setState("loading");
    authedFetch("/api/admin/prohibited")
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
        return res.json() as Promise<AdminProhibitedResponse>;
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

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const kw = newKeyword.trim();
    if (!kw) return;
    setMessage(null);
    setAddLoading(true);
    authedFetch("/api/admin/prohibited", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyword: kw }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Keyword added." });
          setNewKeyword("");
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Add failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Add failed." }))
      .finally(() => setAddLoading(false));
  };

  const handleDelete = (id: string) => {
    setMessage(null);
    setDeletingId(id);
    authedFetch(`/api/admin/prohibited?id=${encodeURIComponent(id)}`, { method: "DELETE" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Keyword removed." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Delete failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Delete failed." }))
      .finally(() => setDeletingId(null));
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Prohibited Policy</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Prohibited Policy</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Prohibited Policy</h1>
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

  const keywords = data?.keywords ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Prohibited Policy
      </h1>

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--muted))] hover:text-[rgb(var(--text))]">
          Admin
        </Link>
        <Link href="/admin/verification" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Verification
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Finance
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

      <form
        onSubmit={handleAdd}
        className="mb-8 flex flex-wrap items-end gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm"
      >
        <label htmlFor="new-keyword" className="sr-only">
          Add prohibited keyword
        </label>
        <input
          id="new-keyword"
          type="text"
          value={newKeyword}
          onChange={(e) => setNewKeyword(e.target.value)}
          placeholder="Keyword"
          disabled={addLoading}
          className="min-w-[200px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={addLoading || !newKeyword.trim()}
          className="rounded-md bg-[rgb(var(--primary))] px-4 py-2 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
        >
          {addLoading ? "…" : "Add keyword"}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
              <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Keyword</th>
              <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Added</th>
              <th className="px-4 py-3 font-medium text-[rgb(var(--text))]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {keywords.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-[rgb(var(--muted))]">
                  No prohibited keywords yet.
                </td>
              </tr>
            ) : (
              keywords.map((k) => (
                <tr
                  key={k.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{k.keyword}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {new Date(k.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={deletingId === k.id}
                      onClick={() => handleDelete(k.id)}
                      className="rounded-md border border-red-600/50 px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-600/10 disabled:opacity-50"
                    >
                      {deletingId === k.id ? "…" : "Delete"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Link href="/admin" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        Back to Admin
      </Link>
    </div>
  );
}
