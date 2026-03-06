"use client";

import { authedFetch } from "@/lib/authed-fetch";
import { useCallback, useEffect, useState } from "react";

const CART_UPDATED_EVENT = "cart-updated";

function fetchCartCount(): Promise<number> {
  return authedFetch("/api/cart")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (Array.isArray(data?.items) ? data.items.length : 0))
    .catch(() => 0);
}

/**
 * Fetches GET /api/cart and displays item count in the nav badge.
 * Listens for "cart-updated" to refetch. Fallback to 0 on loading/error.
 */
export function CartBadgeClient() {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    fetchCartCount().then(setCount);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener(CART_UPDATED_EVENT, handler);
    return () => window.removeEventListener(CART_UPDATED_EVENT, handler);
  }, [refresh]);

  if (count <= 0) return null;

  return (
    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[rgb(var(--bg))] px-1.5 text-xs font-bold text-[rgb(var(--primary))]">
      {count}
    </span>
  );
}
