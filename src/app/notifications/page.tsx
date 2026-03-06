"use client";

import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
  link: string | null;
};

export default function NotificationsPage() {
  const [state, setState] = useState<"loading" | "loaded" | "unauthorized" | "error">("loading");
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchNotifications = useCallback(() => {
    authedFetch("/api/notifications")
      .then((res) => {
        if (res.status === 401) {
          setState("unauthorized");
          return null;
        }
        if (!res.ok) return null;
        return res.json() as Promise<{ notifications: NotificationRow[]; unread_count: number }>;
      })
      .then((data) => {
        if (data) {
          setNotifications(data.notifications ?? []);
          setUnreadCount(data.unread_count ?? 0);
          setState("loaded");
        } else {
          setState("error");
        }
      })
      .catch(() => setState("error"));
  }, []);

  useEffect(() => {
    setState("loading");
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = (id: string) => {
    authedFetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
      .then((res) => {
        if (res.ok) fetchNotifications();
      })
      .catch(() => setMessage({ type: "error", text: "Failed to update." }));
  };

  const handleMarkAllRead = () => {
    setMessage(null);
    authedFetch("/api/notifications/read-all", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then((res) => {
        if (res.ok) {
          setMessage({ type: "success", text: "All marked as read." });
          fetchNotifications();
        } else {
          setMessage({ type: "error", text: "Failed to mark all as read." });
        }
      })
      .catch(() => setMessage({ type: "error", text: "Failed to mark all as read." }));
  };

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">Loading…</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Notifications</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          Please sign in to view notifications.
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Sign in
          </Link>
          <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Shop
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">Notifications</h1>
        <p className="text-[rgb(var(--muted))]">Something went wrong. Try again later.</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          Back to shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--text))]">
          Notifications
          {unreadCount > 0 && (
            <span className="ml-2 rounded-full bg-[rgb(var(--primary))] px-2.5 py-0.5 text-sm font-medium text-[rgb(var(--bg))]">
              {unreadCount}
            </span>
          )}
        </h1>
        <div className="flex gap-2">
          <Link href="/shop" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Shop
          </Link>
          <Link href="/orders" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            Orders
          </Link>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="rounded-lg border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              Mark all as read
            </button>
          )}
        </div>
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

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">No notifications yet</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id}>
              <div
                className={`rounded-2xl border border-[rgb(var(--border))] p-4 shadow-sm ${
                  n.is_read ? "bg-[rgb(var(--card))]" : "bg-[rgb(var(--card))] ring-1 ring-[rgb(var(--primary))]/30"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {n.link ? (
                      <Link
                        href={n.link}
                        className="font-medium text-[rgb(var(--text))] hover:underline"
                        onClick={() => !n.is_read && handleMarkRead(n.id)}
                      >
                        {n.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-[rgb(var(--text))]">{n.title}</span>
                    )}
                    {n.body && (
                      <p className="mt-1 text-sm text-[rgb(var(--muted))]">{n.body}</p>
                    )}
                    <p className="mt-1 text-xs text-[rgb(var(--muted))]">
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ""}
                    </p>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="shrink-0 rounded border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-2.5 py-1 text-xs font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link href="/shop" className="mt-8 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        Back to shop
      </Link>
    </div>
  );
}
