"use client";

import { useLocale } from "@/app/components/LocaleProvider";
import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

const CART_UPDATED_EVENT = "cart-updated";

type CartItem = {
  cartItemId: string;
  productId: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  storeId: string;
  imageUrl?: string | null;
};

type CartData = {
  cartId: string | null;
  items: CartItem[];
  subtotal: number;
  currency: string;
};

type LoadState = "idle" | "loading" | "loaded" | "unauthorized" | "error";

export default function CartPage() {
  const { t } = useLocale();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [cart, setCart] = useState<CartData | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({});
  const [itemError, setItemError] = useState<{ productId: string; text: string } | null>(null);
  const updatingRef = useRef(false);

  const refresh = useCallback((silent = false): Promise<void> => {
    if (!silent) setLoadState("loading");
    return authedFetch("/api/cart")
      .then((res) => {
        if (res.status === 401) {
          setLoadState("unauthorized");
          return null;
        }
        if (!res.ok) {
          setLoadState("error");
          return null;
        }
        return res.json();
      })
      .then((data: CartData | null) => {
        if (data !== null) {
          setCart(data);
          setLoadState("loaded");
          setActionError(null);
        }
      })
      .catch(() => setLoadState("error"));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function setQuantity(item: CartItem, nextQty: number) {
    if (updatingRef.current || nextQty < 0) return;
    setActionError(null);
    setItemError(null);
    setDraftQuantities((prev) => {
      const next = { ...prev };
      delete next[item.productId];
      return next;
    });
    updatingRef.current = true;
    setUpdatingId(item.cartItemId);
    try {
      const res = await authedFetch("/api/cart/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: item.productId, quantity: nextQty }),
      });
      const data = await res.json().catch(() => ({})) as { quantity?: number; error?: string };
      const returnedQty = typeof data?.quantity === "number" ? data.quantity : -1;
      if (res.ok && returnedQty >= 0) {
        setCart((prev) => {
          if (!prev) return prev;
          if (returnedQty === 0) {
            const nextItems = prev.items.filter((i) => i.productId !== item.productId);
            const subtotal = nextItems.reduce((s, i) => s + i.price * i.quantity, 0);
            return { ...prev, items: nextItems, subtotal: Math.round(subtotal * 100) / 100 };
          }
          const nextItems = prev.items.map((i) =>
            i.productId === item.productId ? { ...i, quantity: returnedQty } : i
          );
          const subtotal = nextItems.reduce((s, i) => s + i.price * i.quantity, 0);
          return { ...prev, items: nextItems, subtotal: Math.round(subtotal * 100) / 100 };
        });
        window.dispatchEvent(new Event(CART_UPDATED_EVENT));
      } else {
        const msg = (data?.error as string) || t("cartUpdateFailed");
        if (msg.toLowerCase().includes("out of stock") || msg.toLowerCase().includes("stock")) {
          setItemError({ productId: item.productId, text: msg });
        } else {
          setActionError(res.status === 401 ? t("signInToUpdateCart") : msg);
        }
      }
    } catch {
      setActionError(t("cartUpdateFailed"));
    } finally {
      updatingRef.current = false;
      setUpdatingId(null);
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
    await setQuantity(item, qty);
  }

  if (loadState === "loading") {
    return (
      <div className="mx-auto max-w-2xl min-w-0 px-4 sm:px-0">
        <p className="text-[rgb(var(--muted))]">…</p>
      </div>
    );
  }

  if (loadState === "unauthorized") {
    return (
      <div className="mx-auto max-w-2xl min-w-0 px-4 sm:px-0">
        <h1 className="mb-6 border-b border-[rgb(var(--border))]/60 pb-4 text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:pb-6 sm:text-3xl">
          {t("cartTitle")}
        </h1>
        <div className="rounded-2xl border-2 border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">{t("signInToViewCart")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link
              href="/auth"
              className="inline-block rounded-xl bg-[rgb(var(--primary))] px-8 py-3 font-bold text-[rgb(var(--bg))] shadow-lg transition hover:opacity-90"
            >
              {t("signIn")}
            </Link>
            <Link
              href="/shop"
              className="inline-block rounded-xl border-2 border-[rgb(var(--border))] px-8 py-3 font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--card))]"
            >
              {t("shopNow")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadState === "error") {
    return (
      <div className="mx-auto max-w-2xl min-w-0 px-4 sm:px-0">
        <h1 className="mb-6 border-b border-[rgb(var(--border))]/60 pb-4 text-2xl font-bold tracking-tight text-[rgb(var(--text))] sm:pb-6 sm:text-3xl">
          {t("cartTitle")}
        </h1>
        <div className="rounded-2xl border-2 border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">{t("cartError")}</p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-xl bg-[rgb(var(--primary))] px-8 py-3 font-bold text-[rgb(var(--bg))] shadow-lg transition hover:opacity-90"
          >
            {t("shopNow")}
          </Link>
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const isEmpty = items.length === 0;
  const subtotal = cart?.subtotal ?? 0;
  const currency = cart?.currency ?? "USD";

  return (
    <div className="mx-auto max-w-2xl min-w-0 px-3 sm:px-0">
      <h1 className="mb-4 border-b border-[rgb(var(--border))]/60 pb-3 text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:mb-8 sm:pb-6 sm:text-3xl">
        {t("cartTitle")}
      </h1>
      {isEmpty ? (
        <div className="rounded-2xl border-2 border-dashed border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">{t("cartEmpty")}</p>
          <Link
            href="/shop"
            className="mt-6 inline-block rounded-xl bg-[rgb(var(--primary))] px-8 py-3 font-bold text-[rgb(var(--bg))] shadow-lg transition hover:opacity-90"
          >
            {t("shopNow")}
          </Link>
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {items.map((item) => {
            const isUpdating = updatingId === item.cartItemId;
            return (
              <div
                key={item.cartItemId}
                className="flex flex-col gap-3 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm transition-all duration-200 ease-out sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:p-5 sm:hover:-translate-y-0.5 sm:hover:shadow-lg"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[rgb(var(--text))] break-words text-sm sm:text-base">{item.name}</p>
                  <p className="font-medium text-[rgb(var(--text))]">
                    <span dir="ltr">{item.price.toLocaleString("en-US")} {item.currency} × {item.quantity}</span>
                  </p>
                  {itemError?.productId === item.productId && (
                    <p className="mt-1 text-xs text-amber-600 dark:text-amber-400" role="alert">
                      {itemError.text}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div
                    dir="ltr"
                    className="relative z-10 flex items-center rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setQuantity(item, item.quantity - 1);
                      }}
                      disabled={isUpdating}
                      className="min-h-[44px] min-w-[44px] rounded-l-xl text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))] disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={t("decreaseQuantity")}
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
                      disabled={isUpdating}
                      aria-label={t("quantity") || "Quantity"}
                      className="min-w-[2.5rem] border-0 bg-transparent py-2 text-center font-bold text-[rgb(var(--text))] [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none focus:outline-none disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setQuantity(item, item.quantity + 1);
                      }}
                      disabled={isUpdating}
                      className="min-h-[44px] min-w-[44px] rounded-r-xl text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))] disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label={t("increaseQuantity")}
                    >
                      +
                    </button>
                  </div>
                  <p className="font-bold text-[rgb(var(--text))]">
                    <span dir="ltr">{(item.price * item.quantity).toLocaleString("en-US")} {item.currency}</span>
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setQuantity(item, 0);
                    }}
                    disabled={isUpdating}
                    className="min-h-[44px] rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t("remove")}
                  </button>
                </div>
              </div>
            );
          })}
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm sm:p-6">
            <p className="text-lg font-bold text-[rgb(var(--text))] sm:text-xl">
              <>{t("total")}: <span dir="ltr">{subtotal.toLocaleString("en-US")} {currency}</span></>
            </p>
            <p className="mt-0.5 text-sm text-[rgb(var(--muted))]">
              <span dir="ltr">{items.reduce((s, i) => s + i.quantity, 0)}</span> {t("items")}
            </p>
          </div>
          {actionError && (
            <p className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-600">
              {actionError}
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <Link
              href="/shop"
              className="min-h-[48px] w-full flex items-center justify-center rounded-xl border-2 border-[rgb(var(--border))] px-6 py-3 font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--card))] sm:w-auto"
            >
              {t("continueShopping")}
            </Link>
            <Link
              href="/cart"
              className="min-h-[52px] w-full flex items-center justify-center rounded-xl bg-[rgb(var(--primary))] px-6 py-3.5 text-base font-bold text-[rgb(var(--bg))] shadow-lg transition hover:opacity-90 sm:min-h-[48px] sm:w-auto"
            >
              {t("checkout")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
