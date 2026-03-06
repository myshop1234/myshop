"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type UserRow = {
  id: string;
  full_name: string | null;
  role: string;
  created_at: string;
  stores_count: number;
  orders_count: number;
};

type AdminUsersResponse = {
  users: UserRow[];
  user_count?: number;
};

const ROLE_OPTIONS = [
  { value: "all", label: "All roles" },
  { value: "user", label: "User" },
  { value: "merchant", label: "Merchant" },
  { value: "admin", label: "Admin" },
] as const;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name_az", label: "Name A→Z" },
  { value: "name_za", label: "Name Z→A" },
  { value: "orders", label: "Orders (desc)" },
  { value: "stores", label: "Stores (desc)" },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]["value"];

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function sortUsers(rows: UserRow[], sortKey: SortKey): UserRow[] {
  const arr = [...rows];
  switch (sortKey) {
    case "newest":
      return arr.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    case "oldest":
      return arr.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    case "orders":
      return arr.sort((a, b) => b.orders_count - a.orders_count);
    case "stores":
      return arr.sort((a, b) => b.stores_count - a.stores_count);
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

function buildUsersQuery(roleFilter: string): string {
  const params = new URLSearchParams();
  if (roleFilter && roleFilter !== "all") params.set("role", roleFilter);
  return params.toString();
}

export default function AdminUsersPage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("newest");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    setErrorDetail(null);
    const qs = buildUsersQuery(roleFilter);
    const url = qs ? `/api/admin/users?${qs}` : "/api/admin/users";
    authedFetch(url)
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
        return res.json() as Promise<AdminUsersResponse>;
      })
      .then((json) => {
        if (cancelled) return;
        if (json) {
          setData(json);
          setUsers(Array.isArray(json?.users) ? json.users : []);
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
  }, [roleFilter]);

  const searchTerm = searchInput.trim().toLowerCase();
  const filteredUsers = useMemo(
    () =>
      searchTerm === ""
        ? users
        : users.filter((m) => {
            const name = (m.full_name ?? "").toLowerCase();
            const id = (m.id ?? "").toLowerCase();
            return name.includes(searchTerm) || id.includes(searchTerm);
          }),
    [users, searchTerm]
  );
  const sortedUsers = useMemo(
    () => sortUsers(filteredUsers, sortKey),
    [filteredUsers, sortKey]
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Users</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Users</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Admin Users</h1>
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
        Admin Users
      </h1>

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-3">
        <label htmlFor="admin-users-q" className="sr-only">
          Search by name or profile ID
        </label>
        <input
          id="admin-users-q"
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Name or profile ID"
          className="h-9 min-w-[160px] max-w-[220px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        />
        <label htmlFor="admin-users-role" className="text-sm text-[rgb(var(--muted))]">
          Role:
        </label>
        <select
          id="admin-users-role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-9 min-w-[100px] rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <label htmlFor="admin-users-sort" className="text-sm text-[rgb(var(--muted))]">
          Sort by:
        </label>
        <select
          id="admin-users-sort"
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
            setRoleFilter("all");
            setSortKey("newest");
          }}
          className="h-9 rounded-md border border-[rgb(var(--border))] bg-transparent px-3 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
        >
          Clear
        </button>
      </div>

      <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
        {sortedUsers.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-[rgb(var(--muted))]">
              {users.length === 0 ? "No users found." : "No users match this filter."}
            </p>
            {(searchTerm || roleFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setRoleFilter("all");
                }}
                className="mt-4 text-sm font-medium text-[rgb(var(--primary))] hover:underline"
              >
                Clear filter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">User</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Profile ID</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Role</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Stores</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Orders</th>
                  <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                </tr>
              </thead>
              <tbody>
                {sortedUsers.map((u, i) => (
                  <tr
                    key={u.id}
                    className={`border-b border-[rgb(var(--border))]/60 last:border-b-0 transition-colors ${
                      i % 2 === 0
                        ? "bg-[rgb(var(--border))]/5 hover:bg-[rgb(var(--border))]/15"
                        : "bg-[rgb(var(--border))]/12 hover:bg-[rgb(var(--border))]/20"
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">
                      {u.full_name ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                      {shortId(u.id)}
                    </td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{u.role}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{u.stores_count}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">{u.orders_count}</td>
                    <td className="px-4 py-3 text-[rgb(var(--muted))]">
                      {u.created_at ? new Date(u.created_at).toLocaleString() : "—"}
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
        <Link href="/admin/merchants" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Merchants
        </Link>
        <Link href="/admin/stores" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Stores
        </Link>
        <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Home
        </Link>
      </div>
    </div>
  );
}
