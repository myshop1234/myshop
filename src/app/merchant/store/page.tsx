"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type StoreRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  verification_status: string;
  is_verified: boolean;
  verification_requested_at: string | null;
  admin_note: string | null;
  reviewed_at: string | null;
  logo_url: string | null;
  store_terms: string | null;
};

type MerchantStoresResponse = {
  stores: StoreRow[];
};

export default function MerchantStorePage() {
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<MerchantStoresResponse | null>(null);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [resubmitLoading, setResubmitLoading] = useState<string | null>(null);
  const [resubmitForm, setResubmitForm] = useState<Record<string, { name: string; slug: string; description: string }>>({});
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Record<string, { name: string; slug: string; description: string; store_terms: string }>>({});
  const [updateLoading, setUpdateLoading] = useState<string | null>(null);
  const [logoLoading, setLogoLoading] = useState<string | null>(null);

  const refetch = () => {
    setState("loading");
    authedFetch("/api/merchant/stores")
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
        return res.json() as Promise<MerchantStoresResponse>;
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
    let cancelled = false;
    refetch();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleResubmit = (s: StoreRow) => {
    setMessage(null);
    const form = resubmitForm[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "" };
    setResubmitLoading(s.id);
    authedFetch("/api/merchant/stores/resubmit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId: s.id,
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase(),
        description: form.description.trim() || undefined,
      }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Submitted." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Resubmit failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Resubmit failed." }))
      .finally(() => setResubmitLoading(null));
  };

  const handleUpdateStore = (s: StoreRow) => {
    setMessage(null);
    const form = editForm[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" };
    setUpdateLoading(s.id);
    authedFetch("/api/merchant/stores/update", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId: s.id,
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase(),
        description: form.description.trim() || undefined,
        store_terms: form.store_terms.trim() || undefined,
      }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({
            type: "success",
            text: body.resubmitted
              ? "Store resubmitted for approval because slug changed."
              : "Store updated.",
          });
          setEditingStoreId(null);
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Update failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Update failed." }))
      .finally(() => setUpdateLoading(null));
  };

  const handleLogoUpload = (s: StoreRow, file: File) => {
    setMessage(null);
    setLogoLoading(s.id);
    const formData = new FormData();
    formData.append("file", file);
    authedFetch(`/api/merchant/stores/${s.id}/logo`, {
      method: "POST",
      body: formData,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Logo updated." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Upload failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Upload failed." }))
      .finally(() => setLogoLoading(null));
  };

  const handleLogoRemove = (s: StoreRow) => {
    setMessage(null);
    setLogoLoading(s.id);
    authedFetch(`/api/merchant/stores/${s.id}/logo`, { method: "DELETE" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Logo removed." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Remove failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Remove failed." }))
      .finally(() => setLogoLoading(null));
  };

  const handleRequestVerification = (currentStoreId: string) => {
    setMessage(null);
    setRequestingId(currentStoreId);
    authedFetch("/api/merchant/verification/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId: currentStoreId }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: "Verification requested." });
          refetch();
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Request failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Request failed." }))
      .finally(() => setRequestingId(null));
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">My Store</h1>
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

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">My Store</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied. Merchant or admin only.
        </p>
        <div className="mt-4 flex flex-wrap gap-4">
          <Link href="/merchant/onboarding" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Merchant Onboarding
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">My Store</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const stores = data?.stores ?? [];
  const primaryStore = stores[0];
  const verificationStatus = primaryStore?.verification_status ?? "unverified";
  const canRequest = verificationStatus === "unverified" || verificationStatus === "rejected";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        My Store
      </h1>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
        <Link href="/merchant/products" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Products
        </Link>
        <Link href="/merchant/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Orders
        </Link>
        <Link href="/merchant/balance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Balance
        </Link>
      </div>

      {stores.length === 0 ? (
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          No store found.
        </p>
      ) : (
        <div className="space-y-4">
          {stores.map((s) =>
            s.status === "rejected" ? (
              <div
                key={s.id}
                className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm"
              >
                <h2 className="text-lg font-semibold text-[rgb(var(--text))]">Your store was rejected</h2>
                <p className="mt-1 text-sm text-[rgb(var(--muted))]">
                  You can update your store details and resubmit for approval.
                </p>
                {s.admin_note && (
                  <div className="mt-3 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50 px-3 py-2 text-sm text-[rgb(var(--text))]">
                    <span className="font-medium text-[rgb(var(--muted))]">Admin note: </span>
                    {s.admin_note}
                  </div>
                )}
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store name</label>
                    <input
                      type="text"
                      value={resubmitForm[s.id]?.name ?? s.name}
                      onChange={(e) =>
                        setResubmitForm((prev) => ({
                          ...prev,
                          [s.id]: { ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "" }), name: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Slug</label>
                    <input
                      type="text"
                      value={resubmitForm[s.id]?.slug ?? s.slug}
                      onChange={(e) =>
                        setResubmitForm((prev) => ({
                          ...prev,
                          [s.id]: {
                            ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "" }),
                            slug: e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase(),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    />
                    <p className="mt-1 text-xs text-[rgb(var(--muted))]">Lowercase letters, numbers, and hyphens only.</p>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Description (optional)</label>
                    <textarea
                      value={resubmitForm[s.id]?.description ?? s.description ?? ""}
                      onChange={(e) =>
                        setResubmitForm((prev) => ({
                          ...prev,
                          [s.id]: {
                            ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "" }),
                            description: e.target.value,
                          },
                        }))
                      }
                      rows={3}
                      className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!!resubmitLoading}
                    onClick={() => handleResubmit(s)}
                    className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                  >
                    {resubmitLoading === s.id ? "Submitting…" : "Resubmit for approval"}
                  </button>
                </div>
              </div>
            ) : (
              <div key={s.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
                  <div className="flex flex-wrap items-center gap-4">
                    {s.logo_url ? (
                      <img
                        src={s.logo_url}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-xl border border-[rgb(var(--border))]/60 object-cover"
                      />
                    ) : null}
                    <div>
                      <p className="font-semibold text-[rgb(var(--text))]">{s.name}</p>
                      <p className="text-sm text-[rgb(var(--muted))]">/{s.slug}</p>
                    {s.status === "approved" && (
                      <Link
                        href={`/store/${encodeURIComponent(s.slug)}`}
                        className="mt-2 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
                      >
                        View public store →
                      </Link>
                    )}
                    {s.status === "pending" && (
                      <p className="mt-2 text-sm text-[rgb(var(--muted))]">Waiting for admin approval</p>
                    )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {s.status === "approved" && editingStoreId !== s.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStoreId(s.id);
                          setEditForm((prev) => ({
                            ...prev,
                            [s.id]: { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" },
                          }));
                        }}
                        className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-2.5 py-1.5 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                      >
                        Edit Store
                      </button>
                    )}
                    {/* Store approval status (stores.status) */}
                    {s.status === "approved" && (
                      <span className="rounded-md bg-green-600/20 px-2.5 py-1 text-sm font-medium text-green-500">
                        Approved
                      </span>
                    )}
                    {s.status === "pending" && (
                      <span className="rounded-md bg-amber-600/20 px-2.5 py-1 text-sm font-medium text-amber-500">
                        Pending
                      </span>
                    )}
                    {s.status === "rejected" && (
                      <span className="rounded-md bg-red-600/20 px-2.5 py-1 text-sm font-medium text-red-500">
                        Rejected
                      </span>
                    )}
                    {/* Verification status (verification_status / is_verified) */}
                    {s.verification_status === "verified" && (
                      <span className="rounded-md bg-green-600/20 px-2.5 py-1 text-sm font-medium text-green-500">
                        Verified
                      </span>
                    )}
                    {s.verification_status === "pending" && (
                      <span className="rounded-md bg-amber-600/20 px-2.5 py-1 text-sm font-medium text-amber-500">
                        Verification pending
                      </span>
                    )}
                    {s.verification_status === "rejected" && (
                      <span className="text-sm text-[rgb(var(--muted))]">Verification rejected</span>
                    )}
                    {s.verification_status === "unverified" && (
                      <span className="text-sm text-[rgb(var(--muted))]">Unverified</span>
                    )}
                  </div>
                </div>
                {s.status === "approved" && editingStoreId === s.id && (
                  <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-[rgb(var(--text))]">Edit Store</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store name</label>
                        <input
                          type="text"
                          value={editForm[s.id]?.name ?? s.name}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              [s.id]: { ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" }), name: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Slug</label>
                        <input
                          type="text"
                          value={editForm[s.id]?.slug ?? s.slug}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" }),
                                slug: e.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase(),
                              },
                            }))
                          }
                          className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                        />
                        <p className="mt-1 text-xs text-[rgb(var(--muted))]">Changing slug will resubmit the store for approval.</p>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Description (optional)</label>
                        <textarea
                          value={editForm[s.id]?.description ?? s.description ?? ""}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" }),
                                description: e.target.value,
                              },
                            }))
                          }
                          rows={3}
                          className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store terms (optional)</label>
                        <textarea
                          value={editForm[s.id]?.store_terms ?? s.store_terms ?? ""}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              [s.id]: {
                                ...(prev[s.id] ?? { name: s.name, slug: s.slug, description: s.description ?? "", store_terms: s.store_terms ?? "" }),
                                store_terms: e.target.value,
                              },
                            }))
                          }
                          rows={4}
                          placeholder="Terms and conditions for your store. Shown on product pages."
                          className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store logo</label>
                        <div className="flex flex-wrap items-center gap-3">
                          {s.logo_url ? (
                            <>
                              <img
                                src={s.logo_url}
                                alt=""
                                className="h-16 w-16 rounded-lg border border-[rgb(var(--border))]/60 object-cover"
                              />
                              <button
                                type="button"
                                disabled={!!logoLoading}
                                onClick={() => handleLogoRemove(s)}
                                className="rounded-md border border-[rgb(var(--border))] px-2.5 py-1.5 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 disabled:opacity-50"
                              >
                                {logoLoading === s.id ? "…" : "Remove logo"}
                              </button>
                            </>
                          ) : null}
                          <label className="cursor-pointer rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-1.5 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/10">
                            {s.logo_url ? "Change logo" : "Upload logo"}
                            <input
                              type="file"
                              accept="image/jpeg,image/jpg,image/png,image/webp"
                              className="sr-only"
                              disabled={!!logoLoading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleLogoUpload(s, file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                        <p className="mt-1 text-xs text-[rgb(var(--muted))]">JPG, PNG or WebP, max 2MB.</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={!!updateLoading}
                          onClick={() => handleUpdateStore(s)}
                          className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                        >
                          {updateLoading === s.id ? "Saving…" : "Save"}
                        </button>
                        <button
                          type="button"
                          disabled={!!updateLoading}
                          onClick={() => setEditingStoreId(null)}
                          className="rounded-xl border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          )}
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          {canRequest && (
            <div className="pt-2">
              <button
                type="button"
                disabled={!!requestingId}
                onClick={() => handleRequestVerification(primaryStore.id)}
                className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
              >
                {requestingId ? "…" : "Request Verification"}
              </button>
            </div>
          )}
          {message && (
            <p
              className={
                message.type === "success"
                  ? "text-sm font-medium text-green-600"
                  : "text-sm text-red-600"
              }
              role={message.type === "error" ? "alert" : "status"}
            >
              {message.text}
            </p>
          )}
        </div>
        </div>
      )}

      <Link href="/shop" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        Back to shop
      </Link>
    </div>
  );
}
