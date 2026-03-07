"use client";

import { useLocale } from "@/app/components/LocaleProvider";
import { authedFetch } from "@/lib/authed-fetch";
import { useState } from "react";

type Product = {
  id: string;
  slug: string;
  name_ar: string;
  price_iqd: number;
};

const CART_UPDATED_EVENT = "cart-updated";

export function AddToCartButton({
  product,
  quantity: quantityProp = 1,
  className = "",
}: {
  product: Product;
  quantity?: number;
  className?: string;
}) {
  const { t } = useLocale();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<"added" | "signin" | "failed" | null>(null);
  const quantity = Math.max(1, Math.min(10000, Math.floor(Number(quantityProp) || 1)));

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await authedFetch("/api/cart/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity }),
      });
      if (res.ok) {
        setMessage("added");
        window.dispatchEvent(new Event(CART_UPDATED_EVENT));
        setTimeout(() => setMessage(null), 1000);
      } else if (res.status === 401) {
        setMessage("signin");
      } else {
        setMessage("failed");
      }
    } catch {
      setMessage("failed");
    } finally {
      setLoading(false);
    }
  }

  const label =
    message === "added"
      ? "Added"
      : message === "signin"
        ? "Please sign in"
        : message === "failed"
          ? "Failed to add"
          : t("addToCart");

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={loading}
    >
      {loading && !message ? "…" : label}
    </button>
  );
}
