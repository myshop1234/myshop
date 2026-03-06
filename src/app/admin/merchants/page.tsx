"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type MerchantRow = {
  id: string;
  full_name: string | null;
  role: string;
  created_at: string;
  stores_count: number;
  approved_stores_count: number;
  products_count: number;
};

type AdminMerchantsResponse = {
  merchants: MerchantRow[];
  merchant_count?: number;
};

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "stores", label: "Stores (desc)" },
  { value: "approved_stores", label: "Approved stores (desc)" },
  { value: "products", label: "Products (desc)" },
  { value: "name_az", label: "Name A→Z" },
  { value: "name_za", label: "Name Z→A" },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]["value"];

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function sortMerchants(rows: MerchantRow[], sortKey: SortKey): MerchantRow[] {
  const arr = [...rows];
  switch (sortKey) {
    case "newest":
      return arr.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    case "oldest":
      return arr.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    case "stores":
      return arr.sort((a, b) => b.stores_count - a.stores_count);
    case "approved_stores":
      return arr.sort((a, b) => b.approved_stores_count - a.approved_stores_count);
    case "products":
      return arr.sort((a, b) => b.products_count - a.products_count);
    case "name_az":
      return arr.sort((a, b) => {
        const na = (a.full_name ?? "").toLowerCase() || a.id;
        const nb = (b.full_name ?? "").toLowerCase() || b.id;
        return na.localeCompare(nb) || a.id.localeCompare(b.id);
      });
    case "name_za":
      return arr.sort((a, b) => {
        const na = (a.full_name ?? "").toLowerCase() || a.id;
        const nb = (b.full_name ?? "").toLowerCase() || b.id;
        return nb.localeCompare(na) || b.id.localeCompare(a.id);
      });
    default:
      return arr;
  }
}

export default function AdminMerchantsPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminMerchantsResponse | null>(null);
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("newest");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    setErrorDetail(null);
    authedFetch("/api/admin/merchants")
      .then((res) => {
        if (cancelled) return null;
        if (res.status === 401) {
          setState("unauthorized");
          return null;
        }
        if (res.status === 403) {
          setState("forbidden");
          return null;
        }
        if (!res.ok) return null;
        return res.json() as Promise<AdminMerchantsResponse>;
      })
      .then((json) => {
        if (cancelled) return;
        if (json) {
          setData(json);
          setMerchants(Array.isArray(json?.merchants) ? json.merchants : []);
          setState("loaded");
        } else {
          setState("error");
          setErrorDetail("Request failed.");
        }
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const searchTerm = searchInput.trim().toLowerCase();
  const filteredMerchants = useMemo(
    () =>
      searchTerm === ""
        ? merchants
        : merchants.filter((m) => {
            const name = (m.full_name ?? "").toLowerCase();
            const id = (m.id ?? "").toLowerCase();
            return name.includes(searchTerm) || id.includes(searchTerm);
          }),
    [merchants, searchTerm]
  );
  const sortedMerchants = useMemo(
    () => sortMerchants(filteredMerchants, sortKey),
    [filteredMerchants, sortKey]
  );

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Merchants</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Merchants</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Merchants</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        {errorDetail && (
          <p className="mt-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2 font-mono text-sm text-[rgb(var(--muted))]">
            {errorDetail}
          </p>
        )}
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
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Admin Merchants
      </h1>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
        <label htmlFor="admin-merchants-q" className="sr-only">
          Search by name or profile ID
        </label>
        <input
          id="admin-merchants-q"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Name or profile ID"
          className="h-9 min-w-[160px] max-w-[220px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <label htmlFor="admin-merchants-sort" className="text-sm text-[rgb(var(--muted))]">
          Sort by:
        </label>
        <select
          id="admin-merchants-sort"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="h-9 min-w-[140px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setSearchInput("");
            setSortKey("newest");
          }}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-transparent px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          Clear
        </button>
      </div>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        {sortedMerchants.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[rgb(var(--muted))]">
              {merchants.length === 0 ? "No merchants found." : "No merchants match this filter."}
            </p>
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="mt-4 text-sm font-medium text-[rgb(var(--primary))] hover:underline"
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Merchant</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Profile ID</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Stores</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Approved Stores</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Products</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedMerchants.map((m, i) => (
                  <tr
                    key={m.id}
                    className={`border-b border-[rgb(var(--border))]/60 last:border-b-0 transition-colors ${
                      i % 2 === 0
                        ? "bg-[rgb(var(--border))]/5 hover:bg-[rgb(var(--border))]/15"
                        : "bg-[rgb(var(--border))]/12 hover:bg-[rgb(var(--border))]/20"
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">
                      {m.full_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(m.id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{m.stores_count}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {m.approved_stores_count}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{m.products_count}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {m.created_at ? new Date(m.created_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/stores?owner_id=${encodeURIComponent(m.id)}`}
                        className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
                      >
                        View stores
                      </Link>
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
        <Link href="/admin/users" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Users
        </Link>
        <Link href="/admin/stores" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Stores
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
