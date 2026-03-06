"use client";

import { authedFetch } from "@/lib/authed-fetch";
import { useCallback, useEffect, useState } from "react";

function fetchUnreadCount(): Promise<number> {
  return authedFetch("/api/notifications")
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (typeof data?.unread_count === "number" ? data.unread_count : 0))
    .catch(() => 0);
}

/**
 * Fetches GET /api/notifications and displays unread count in the nav badge.
 */
export function NotificationsBadgeClient() {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    fetchUnreadCount().then(setCount);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (count <= 0) return null;

  return (
    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[rgb(var(--primary))] px-1.5 text-xs font-bold text-[rgb(var(--bg))]">
      {count > 99 ? "99+" : count}
    </span>
  );
}
