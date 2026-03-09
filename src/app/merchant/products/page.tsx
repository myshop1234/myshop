"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type MerchantProduct = {
  id: string;
  store_id: string;
  name: string;
  price: number;
  currency: string;
  is_active: boolean;
  product_type: string;
  is_unlimited: boolean;
  stock: number | null;
  created_at: string;
  image_url?: string | null;
};

type StoreOption = { id: string; name: string; slug: string; status: string };

function refetchProducts(
  setState: React.Dispatch<React.SetStateAction<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">>,
  setProducts: React.Dispatch<React.SetStateAction<MerchantProduct[]>>
) {
  setState("loading");
  authedFetch("/api/merchant/products")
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
      return res.json() as Promise<{ products: MerchantProduct[] }>;
    })
    .then((json) => {
      if (json) {
        setProducts(json.products ?? []);
        setState("loaded");
      } else {
        setState("error");
      }
    })
    .catch(() => setState("error"));
}

function StockBadge({ product }: { product: MerchantProduct }) {
  if (product.is_unlimited) {
    return (
      <span className="rounded-md bg-emerald-600/20 px-2 py-0.5 text-xs font-medium text-emerald-500">
        Unlimited
      </span>
    );
  }
  const stock = product.stock ?? 0;
  if (stock <= 0) {
    return (
      <span className="rounded-md bg-red-600/20 px-2 py-0.5 text-xs font-medium text-red-500">
        Out of stock
      </span>
    );
  }
  if (stock <= 5) {
    return (
      <span className="rounded-md bg-amber-600/20 px-2 py-0.5 text-xs font-medium text-amber-500">
        Low stock
      </span>
    );
  }
  return (
    <span className="rounded-md bg-[rgb(var(--border))]/60 px-2 py-0.5 text-xs text-[rgb(var(--muted))]">
      Stock: {stock}
    </span>
  );
}

type FormProduct = {
  storeId: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  product_type: "physical" | "digital";
  is_unlimited: boolean;
  stock: string;
};

const emptyForm: FormProduct = {
  storeId: "",
  name: "",
  description: "",
  price: "",
  currency: "USD",
  product_type: "digital",
  is_unlimited: true,
  stock: "",
};

export default function MerchantProductsPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">("loading");
  const [products, setProducts] = useState<MerchantProduct[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [modal, setModal] = useState<"add" | "edit" | null>(null);
  const [editingProduct, setEditingProduct] = useState<MerchantProduct | null>(null);
  const [form, setForm] = useState<FormProduct>(emptyForm);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [uploadingImageId, setUploadingImageId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadStores = useCallback(() => {
    authedFetch("/api/merchant/stores")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { stores?: StoreOption[] } | null) => {
        if (json?.stores?.length) setStores(json.stores);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    loadStores();
    authedFetch("/api/merchant/products")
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
        return res.json() as Promise<{ products: MerchantProduct[] }>;
      })
      .then((json) => {
        if (cancelled) return;
        if (json) {
          setProducts(json.products ?? []);
          setState("loaded");
        }
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [loadStores]);

  const openAdd = () => {
    setEditingProduct(null);
    setForm({
      ...emptyForm,
      storeId: stores[0]?.id ?? "",
      currency: "USD",
    });
    setModal("add");
  };

  const openEdit = (p: MerchantProduct) => {
    setEditingProduct(p);
    setForm({
      storeId: p.store_id,
      name: p.name,
      description: "",
      price: String(p.price),
      currency: p.currency,
      product_type: p.product_type as "physical" | "digital",
      is_unlimited: p.is_unlimited,
      stock: p.stock == null ? "" : String(p.stock),
    });
    setModal("edit");
  };

  const closeModal = () => {
    setModal(null);
    setEditingProduct(null);
    setForm(emptyForm);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitLoading(true);

    const payload: Record<string, unknown> = {
      storeId: form.storeId,
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: Number(form.price),
      currency: form.currency,
      product_type: form.product_type,
      is_unlimited: form.product_type === "digital" ? form.is_unlimited : false,
      stock: form.product_type === "physical" ? Number(form.stock) : form.is_unlimited ? null : Number(form.stock) || 0,
    };

    if (modal === "add") {
      authedFetch("/api/merchant/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (res) => {
          const body = await res.json().catch(() => ({}));
          return { res, body };
        })
        .then(({ res, body }) => {
          if (res.ok && body?.product) {
            setMessage({ type: "success", text: "Product created." });
            closeModal();
            refetchProducts(setState, setProducts);
          } else {
            setMessage({ type: "error", text: (body?.error as string) || "Failed to create." });
          }
        })
        .catch(() => setMessage({ type: "error", text: "Failed to create." }))
        .finally(() => setSubmitLoading(false));
      return;
    }

    if (modal === "edit" && editingProduct) {
      const patchPayload: Record<string, unknown> = {
        name: form.name.trim(),
        price: Number(form.price),
        currency: form.currency,
        product_type: form.product_type,
        is_unlimited: form.product_type === "digital" ? form.is_unlimited : false,
        stock: form.product_type === "physical" ? Number(form.stock) : form.is_unlimited ? null : Number(form.stock) || 0,
      };
      authedFetch(`/api/merchant/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchPayload),
      })
        .then(async (res) => {
          const body = await res.json().catch(() => ({}));
          return { res, body };
        })
        .then(({ res, body }) => {
          if (res.ok && body?.product) {
            setMessage({ type: "success", text: "Product updated." });
            closeModal();
            refetchProducts(setState, setProducts);
          } else {
            setMessage({ type: "error", text: (body?.error as string) || "Failed to update." });
          }
        })
        .catch(() => setMessage({ type: "error", text: "Failed to update." }))
        .finally(() => setSubmitLoading(false));
    }
  };

  const storeApproved = (storeId: string) => stores.find((s) => s.id === storeId)?.status === "approved";
  const uploadProductImage = (productId: string, file: File) => {
    setMessage(null);
    setUploadingImageId(productId);
    const form = new FormData();
    form.set("file", file);
    authedFetch(`/api/merchant/products/${productId}/image`, {
      method: "POST",
      body: form,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.image_url) {
          setMessage({ type: "success", text: "Image uploaded." });
          setProducts((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, image_url: body.image_url } : p))
          );
          setEditingProduct((prev) =>
            prev?.id === productId ? { ...prev, image_url: body.image_url } : prev
          );
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Upload failed." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Upload failed." }))
      .finally(() => setUploadingImageId(null));
  };

  const removeProductImage = (productId: string) => {
    setMessage(null);
    setUploadingImageId(productId);
    authedFetch(`/api/merchant/products/${productId}/image`, { method: "DELETE" })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res }) => {
        if (res.ok) {
          setMessage({ type: "success", text: "Image removed." });
          setProducts((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, image_url: null } : p))
          );
          setEditingProduct((prev) =>
            prev?.id === productId ? { ...prev, image_url: null } : prev
          );
        } else {
          setMessage({ type: "error", text: "Failed to remove image." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Failed to remove image." }))
      .finally(() => setUploadingImageId(null));
  };

  const handleToggleActive = (p: MerchantProduct) => {
    setMessage(null);
    if (!p.is_active && !storeApproved(p.store_id)) {
      setMessage({ type: "error", text: "Store not approved. Cannot publish products." });
      return;
    }
    setTogglingId(p.id);
    authedFetch(`/api/merchant/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !p.is_active }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok) {
          setMessage({ type: "success", text: p.is_active ? "Product deactivated." : "Product activated." });
          refetchProducts(setState, setProducts);
        } else {
          setMessage({ type: "error", text: (body?.error as string) || "Failed to toggle." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Failed to toggle." }))
      .finally(() => setTogglingId(null));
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Products</h1>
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
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Products</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Access denied. Merchant or admin only.
        </p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Merchant Products</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const storeNotApproved = stores.some((s) => s.status !== "approved");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        Merchant Products
      </h1>

      {storeNotApproved && (
        <div className="mb-6 rounded-xl border border-amber-600/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Store not approved. Products are drafts only.
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-4">
        <Link href="/merchant/store" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          My Store
        </Link>
        <Link href="/merchant/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Orders
        </Link>
        <Link href="/merchant/balance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Balance
        </Link>
        <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Shop
        </Link>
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

      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={openAdd}
          disabled={stores.length === 0}
          className="rounded-xl bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
        >
          Add Product
        </button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No products yet</p>
          <button
            type="button"
            onClick={openAdd}
            disabled={stores.length === 0}
            className="mt-6 rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
          >
            Add Product
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Image</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Name</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Price</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Type</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Inventory</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Status</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Created</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-[rgb(var(--border))]/60 last:border-b-0">
                  <td className="px-4 py-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[rgb(var(--border))]/60 bg-[rgb(var(--bg))]/50">
                      {p.image_url ? (
                        <img src={p.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-lg text-[rgb(var(--muted))]/60" aria-hidden>📦</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-[rgb(var(--text))]">{p.name}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {Number(p.price).toFixed(2)} {p.currency}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                        p.product_type === "physical"
                          ? "bg-sky-600/20 text-sky-500"
                          : "bg-violet-600/20 text-violet-500"
                      }`}
                    >
                      {p.product_type === "physical" ? "Physical" : "Digital"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StockBadge product={p} />
                  </td>
                  <td className="px-4 py-3">
                    {p.is_active ? (
                      <span className="rounded-md bg-green-600/20 px-2 py-0.5 text-xs font-medium text-green-500">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-md bg-[rgb(var(--border))]/60 px-2 py-0.5 text-xs text-[rgb(var(--muted))]">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-2.5 py-1.5 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(p)}
                        disabled={!!togglingId || (!p.is_active && !storeApproved(p.store_id))}
                        title={!p.is_active && !storeApproved(p.store_id) ? "Store not approved. Cannot publish products." : undefined}
                        className="rounded-md bg-[rgb(var(--primary))]/15 px-2.5 py-1.5 text-xs font-medium text-[rgb(var(--primary))] transition hover:bg-[rgb(var(--primary))]/25 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {togglingId === p.id ? "…" : p.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-xl">
            <h2 id="product-modal-title" className="mb-4 text-xl font-semibold text-[rgb(var(--text))]">
              {modal === "add" ? "Add Product" : "Edit Product"}
            </h2>
            {modal === "edit" && editingProduct && (
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Product image</label>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                    {editingProduct.image_url ? (
                      <img src={editingProduct.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-2xl text-[rgb(var(--muted))]/60" aria-hidden>📦</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadProductImage(editingProduct.id, f);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={!!uploadingImageId}
                      className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/20 disabled:opacity-50"
                    >
                      {uploadingImageId === editingProduct.id ? "…" : "Upload image"}
                    </button>
                    {editingProduct.image_url && (
                      <button
                        type="button"
                        onClick={() => removeProductImage(editingProduct.id)}
                        disabled={!!uploadingImageId}
                        className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-1.5 text-sm font-medium text-red-500 hover:bg-red-500/20 disabled:opacity-50"
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-xs text-[rgb(var(--muted))]">Max 3 images per product, 2MB each. JPG, PNG or WebP.</p>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              {modal === "add" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Store</label>
                  <select
                    value={form.storeId}
                    onChange={(e) => setForm((f) => ({ ...f, storeId: e.target.value }))}
                    className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    required
                  >
                    <option value="">Select store</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Description (optional)</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Price</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Currency</label>
                  <input
                    type="text"
                    value={form.currency}
                    onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                    className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Type</label>
                <select
                  value={form.product_type}
                  onChange={(e) => {
                    const v = e.target.value as "physical" | "digital";
                    setForm((f) => ({
                      ...f,
                      product_type: v,
                      is_unlimited: v === "digital",
                      stock: v === "physical" ? "1" : "",
                    }));
                  }}
                  className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                >
                  <option value="digital">Digital</option>
                  <option value="physical">Physical</option>
                </select>
              </div>
              {form.product_type === "digital" && (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_unlimited"
                    checked={form.is_unlimited}
                    onChange={(e) => setForm((f) => ({ ...f, is_unlimited: e.target.checked, stock: "" }))}
                    className="rounded border-[rgb(var(--border))]"
                  />
                  <label htmlFor="is_unlimited" className="text-sm text-[rgb(var(--text))]">
                    Unlimited stock
                  </label>
                </div>
              )}
              {form.product_type === "physical" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Stock</label>
                  <input
                    type="number"
                    min={1}
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                    required={form.product_type === "physical"}
                  />
                </div>
              )}
              {form.product_type === "digital" && !form.is_unlimited && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-[rgb(var(--text))]">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                    className="w-full rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2 text-[rgb(var(--text))]"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-[rgb(var(--border))] px-4 py-2 text-sm font-medium text-[rgb(var(--text))] hover:bg-[rgb(var(--border))]/30"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="rounded-lg bg-[rgb(var(--primary))] px-4 py-2 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                >
                  {submitLoading ? "…" : modal === "add" ? "Create" : "Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
