"use client";

import { authedFetch } from "@/lib/authed-fetch";
import { useLocale } from "@/app/components/LocaleProvider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type CartItem = {
  cartItemId: string;
  productId: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  storeId: string;
  imageUrl?: string | null;
  maxQuantity: number | null;
};

type CartData = {
  cartId: string | null;
  items: CartItem[];
  subtotal: number;
  currency: string;
};

type LoadState = "idle" | "loading" | "loaded" | "unauthorized" | "error";

export default function CartPage() {
  const router = useRouter();
  const { t } = useLocale();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [cart, setCart] = useState<CartData | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutDebug, setCheckoutDebug] = useState<unknown>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [quantityMessage, setQuantityMessage] = useState<{ productId: string; text: string } | null>(null);
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({});

  const refetchCart = () => {
    authedFetch("/api/cart")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CartData | null) => {
        if (data) setCart(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    let cancelled = false;
    setLoadState("loading");
    authedFetch("/api/cart")
      .then((res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setLoadState("unauthorized");
          return;
        }
        if (!res.ok) {
          setLoadState("error");
          return;
        }
        return res.json();
      })
      .then((data: CartData | undefined) => {
        if (cancelled || data === undefined) return;
        setCart(data);
        setLoadState("loaded");
      })
      .catch(() => {
        if (!cancelled) setLoadState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    window.addEventListener("cart-updated", refetchCart);
    return () => window.removeEventListener("cart-updated", refetchCart);
  }, []);

  async function handleSetQuantity(item: CartItem, newQuantity: number) {
    if (newQuantity < 0) return;
    setUpdatingProductId(item.productId);
    setQuantityMessage(null);
    try {
      const res = await authedFetch("/api/cart/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          quantity: newQuantity,
        }),
      });
      const data = await res.json().catch(() => ({})) as { quantity?: number; error?: string };
      const returnedQty = typeof data?.quantity === "number" ? data.quantity : undefined;
      if (res.ok && typeof returnedQty === "number") {
        const finalQty = returnedQty;
        setCart((prev) => {
          if (!prev) return prev;
          if (finalQty === 0) {
            const nextItems = prev.items.filter((i) => i.productId !== item.productId);
            const subtotal = nextItems.reduce((s, i) => s + i.price * i.quantity, 0);
            return {
              ...prev,
              items: nextItems,
              subtotal: Math.round(subtotal * 100) / 100,
            };
          }
          const nextItems = prev.items.map((i) =>
            i.productId === item.productId ? { ...i, quantity: finalQty } : i
          );
          const subtotal = nextItems.reduce((s, i) => s + i.price * i.quantity, 0);
          return {
            ...prev,
            items: nextItems,
            subtotal: Math.round(subtotal * 100) / 100,
          };
        });
        setDraftQuantities((prev) => {
          const next = { ...prev };
          delete next[item.productId];
          return next;
        });
        window.dispatchEvent(new Event("cart-updated"));
      } else {
        const msg = (data?.error ?? "Failed to update") as string;
        setQuantityMessage({ productId: item.productId, text: msg });
      }
    } catch {
      setQuantityMessage({ productId: item.productId, text: "Failed to update" });
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function submitDraftQuantity(item: CartItem) {
    const draft = draftQuantities[item.productId];
    setDraftQuantities((prev) => {
      const next = { ...prev };
      delete next[item.productId];
      return next;
    });
    if (draft === undefined) return;
    const qty = Math.max(0, Math.floor(Number(draft)));
    if (qty === item.quantity) return;
    await handleSetQuantity(item, qty);
  }

  async function handleCheckout() {
    setCheckoutError(null);
    setCheckoutDebug(null);
    setCheckoutLoading(true);
    let shippingPayload: { shipping_address?: string; shipping_lat?: number; shipping_lng?: number } = {};
    try {
      const raw = typeof window !== "undefined" ? sessionStorage.getItem("myshop-shipping") : null;
      if (raw) {
        const parsed = JSON.parse(raw) as { address?: string | null; lat?: number | null; lng?: number | null } | null;
        if (parsed && (parsed.address != null || (parsed.lat != null && parsed.lng != null))) {
          shippingPayload = {
            shipping_address: typeof parsed.address === "string" ? parsed.address : undefined,
            shipping_lat: typeof parsed.lat === "number" && Number.isFinite(parsed.lat) ? parsed.lat : undefined,
            shipping_lng: typeof parsed.lng === "number" && Number.isFinite(parsed.lng) ? parsed.lng : undefined,
          };
        }
      }
    } catch {
      // ignore
    }
    try {
      const res = await authedFetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(shippingPayload),
      });
      const text = await res.text();
      let data: { error?: string; debug?: unknown; parentOrderId?: string } | null = null;
      if (text) {
        try {
          data = JSON.parse(text) as { error?: string; debug?: unknown; parentOrderId?: string };
        } catch {
          data = null;
        }
      }
      if (res.status === 401) {
        setCheckoutError("Please sign in");
        return;
      }
      if (res.ok && data?.parentOrderId) {
        window.dispatchEvent(new Event("cart-updated"));
        router.push(`/checkout/success?parentOrderId=${encodeURIComponent(data.parentOrderId)}`);
      } else {
        setCheckoutError(`Checkout failed (${res.status}) - ${data?.error ?? "Unknown"}`);
        setCheckoutDebug(data?.debug ?? null);
      }
    } catch {
      setCheckoutError("Checkout failed");
    } finally {
      setCheckoutLoading(false);
    }
  }

  if (loadState === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (loadState === "unauthorized") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Cart</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in
        </p>
        <div className="mt-4 flex gap-4">
          <Link
            href="/auth"
            className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
          >
            Sign in
          </Link>
          <Link
            href="/shop"
            className="text-sm font-medium text-[rgb(var(--primary))] hover:underline"
          >
            {t("backToShop")}
          </Link>
        </div>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Cart</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link
          href="/shop"
          className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          {t("backToShop")}
        </Link>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const subtotal = cart?.subtotal ?? 0;
  const currency = cart?.currency ?? "USD";

  return (
    <div className="mx-auto max-w-2xl min-w-0 px-3 py-4 sm:px-4 sm:py-10">
      <h1 className="mb-4 border-b border-[rgb(var(--border))]/60 pb-3 text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:mb-8 sm:pb-6 sm:text-3xl">
        Cart
      </h1>

      {isEmpty ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-8 text-center shadow-sm sm:p-12">
          <p className="text-[rgb(var(--muted))]">Your cart is empty</p>
          <Link
            href="/shop"
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[rgb(var(--primary))] px-6 py-3 font-medium text-[rgb(var(--bg))] transition hover:opacity-90 sm:mt-6"
          >
            {t("backToShop")}
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3 sm:space-y-4">
            {items.map((item) => {
              const lineTotal = item.price * item.quantity;
              const atMax = item.maxQuantity != null && item.quantity >= item.maxQuantity;
              const updating = updatingProductId === item.productId;
              const msg = quantityMessage?.productId === item.productId ? quantityMessage.text : null;
              return (
                <li
                  key={item.cartItemId}
                  className="flex flex-col gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[rgb(var(--text))] break-words text-sm sm:text-base">{item.name}</p>
                    <p className="mt-0.5 text-xs text-[rgb(var(--muted))] sm:text-sm">
                      <span dir="ltr" className="tabular-nums">{item.price.toFixed(2)}</span> {item.currency} × <span dir="ltr" className="tabular-nums">{item.quantity}</span>
                    </p>
                    {msg && (
                      <p className="mt-1 text-xs text-amber-600 dark:text-amber-400" role="alert">
                        {msg}
                      </p>
                    )}
                    {atMax && !msg && (
                      <p className="mt-1 text-xs text-[rgb(var(--muted))]">{t("maxStockReached")}</p>
                    )}
                  </div>
                  <div className="flex flex-shrink-0 items-center justify-between gap-2 sm:justify-end">
                    <div className="flex items-center gap-0 rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                      <button
                        type="button"
                        aria-label={t("decreaseQuantity")}
                        disabled={updating}
                        onClick={() => handleSetQuantity(item, item.quantity - 1)}
                        className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-l-md text-[rgb(var(--text))] text-lg transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50 disabled:hover:bg-transparent"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={draftQuantities[item.productId] ?? item.quantity}
                        onChange={(e) => {
                          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
                          setDraftQuantities((prev) => ({ ...prev, [item.productId]: v }));
                        }}
                        onBlur={() => submitDraftQuantity(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            (e.currentTarget as HTMLInputElement).blur();
                          }
                        }}
                        disabled={updating}
                        aria-label={t("quantity")}
                        dir="ltr"
                        className="h-11 min-h-[44px] w-12 border-0 bg-transparent py-1 text-center text-base font-medium text-[rgb(var(--text))] tabular-nums [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none focus:outline-none disabled:opacity-50"
                      />
                      <button
                        type="button"
                        aria-label={t("increaseQuantity")}
                        disabled={updating || atMax}
                        onClick={() => handleSetQuantity(item, item.quantity + 1)}
                        className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-[rgb(var(--text))] text-lg transition hover:bg-[rgb(var(--border))]/30 disabled:opacity-50 disabled:hover:bg-transparent"
                      >
                        +
                      </button>
                    </div>
                    <p className="font-semibold text-[rgb(var(--text))] text-sm sm:text-base">
                      <span dir="ltr" className="tabular-nums">{lineTotal.toFixed(2)}</span> {item.currency}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:mt-6 sm:p-6">
            <p className="text-lg font-bold text-[rgb(var(--text))] sm:text-xl">
              {t("subtotal")}: <span dir="ltr" className="tabular-nums">{subtotal.toFixed(2)}</span> {currency}
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:mt-6 sm:gap-4">
            <button
              type="button"
              onClick={handleCheckout}
              disabled={checkoutLoading}
              className="w-full min-h-[52px] rounded-xl bg-[rgb(var(--primary))] px-6 py-3.5 text-base font-bold text-[rgb(var(--bg))] shadow-md transition hover:opacity-90 disabled:opacity-50 sm:min-h-[48px]"
            >
              {checkoutLoading ? `${t("checkout")}…` : t("checkout")}
            </button>
            <Link
              href="/shop"
              className="flex min-h-[44px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] text-center text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/10"
            >
              {t("continueShopping")}
            </Link>
          </div>

          {checkoutError && (
            <>
              <p className="mt-4 text-sm text-red-600" role="alert">
                {checkoutError}
              </p>
              {checkoutDebug != null && (
                <pre className="mt-2 text-xs text-[rgb(var(--muted))] overflow-auto whitespace-pre-wrap break-words">
                  {JSON.stringify(checkoutDebug, null, 2)}
                </pre>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
