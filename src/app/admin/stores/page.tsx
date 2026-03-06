"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
] as const;

const VERIFICATION_OPTIONS = [
  { value: "all", label: "All" },
  { value: "unverified", label: "Unverified" },
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
] as const;

function buildStoresQuery(searchParams: URLSearchParams | null): string {
  if (!searchParams) return "";
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status") ?? "";
  const verification = searchParams.get("verification") ?? "";
  const ownerId = searchParams.get("owner_id")?.trim();
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status && status !== "all") params.set("status", status);
  if (verification && verification !== "all") params.set("verification", verification);
  if (ownerId) params.set("owner_id", ownerId);
  return params.toString();
}

type StoreRow = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  is_verified: boolean;
  verification_status: string;
  admin_note: string | null;
};

type AdminStoresResponse = {
  stores: StoreRow[];
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function AdminStoresContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminStoresResponse | null>(null);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "all");
  const [verification, setVerification] = useState(
    searchParams.get("verification") ?? "all"
  );

  const qs = buildStoresQuery(searchParams);

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setStatus(searchParams.get("status") ?? "all");
    setVerification(searchParams.get("verification") ?? "all");
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    const url = qs ? `/api/admin/stores?${qs}` : "/api/admin/stores";
    authedFetch(url)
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
      .then((json: AdminStoresResponse | undefined) => {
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
  }, [qs]);

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status && status !== "all") params.set("status", status);
    if (verification && verification !== "all") params.set("verification", verification);
    const qs = params.toString();
    router.push(qs ? `/admin/stores?${qs}` : "/admin/stores");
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Stores</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Stores</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Stores</h1>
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
  const needsReview = (s: StoreRow) =>
    s.status === "pending" ||
    s.status === "rejected" ||
    s.verification_status === "pending" ||
    s.verification_status === "rejected";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Stores
      </h1>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
        <label htmlFor="admin-stores-q" className="sr-only">
          Search by name or slug
        </label>
        <input
          id="admin-stores-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && applyFilters()}
          placeholder="Name or slug"
          className="h-9 min-w-[120px] max-w-[180px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <select
          aria-label="Status filter"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Verification filter"
          value={verification}
          onChange={(e) => setVerification(e.target.value)}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm font-medium text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {VERIFICATION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={applyFilters}
          className="h-9 rounded-md bg-[rgb(var(--primary))] px-3 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          Apply
        </button>
        <Link
          href="/admin/stores"
          className="inline-flex h-9 items-center rounded-md border border-[rgb(var(--border))] bg-transparent px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20"
        >
          Clear
        </Link>
      </div>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        {stores.length === 0 ? (
          <p className="p-6 text-[rgb(var(--muted))]">No stores match the filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Name</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Slug</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Owner</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Verification</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                  >
                    <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">
                      {s.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {s.slug}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(s.owner_id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{s.status}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {s.is_verified ? "Verified" : s.verification_status}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {s.created_at ? new Date(s.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {needsReview(s) && (
                          <Link
                            href="/admin/approvals"
                            className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
                          >
                            Review
                          </Link>
                        )}
                        {s.status === "approved" && s.slug && (
                          <Link
                            href={`/store/${encodeURIComponent(s.slug)}`}
                            className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
                          >
                            View store
                          </Link>
                        )}
                        {!needsReview(s) && s.status !== "approved" && "—"}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Admin
        </Link>
        <Link href="/admin/approvals" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Approvals
        </Link>
        <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Home
        </Link>
      </div>
    </div>
  );
}

export default function AdminStoresPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10">
          <p className="text-[rgb(var(--muted))]">Loading…</p>
        </div>
      }
    >
      <AdminStoresContent />
    </Suspense>
  );
}
