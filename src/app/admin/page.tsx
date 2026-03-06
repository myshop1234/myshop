"use client";

import { useLocale } from "@/app/components/LocaleProvider";
import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type DashboardStats = {
  merchants_count: number;
  approved_stores_count: number;
  products_count: number;
  orders_today_count: number;
  pending_approvals_count: number;
  pending_emails_count: number;
  admin_unread_notifications_count: number;
};

export default function AdminPage() {
  const { t } = useLocale();
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    setErrorDetail(null);
    authedFetch("/api/admin/dashboard")
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          setState("unauthorized");
          return;
        }
        if (res.status === 403) {
          setState("forbidden");
          return;
        }
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          const msg = (body?.error as string) || `HTTP ${res.status}`;
          setErrorDetail(`${res.status}: ${msg}`);
          setState("error");
          return;
        }
        const data = (await res.json().catch(() => null)) as DashboardStats | null;
        if (!cancelled && data) {
          setStats(data);
        }
        setState("loaded");
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorDetail(err instanceof Error ? err.message : "Network error");
          setState("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-[rgb(var(--muted))]">{t("loading")}</p>
      </div>
    );
  }

  if (state === "unauthorized") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminTitle")}</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {t("pleaseSignIn")}
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/auth" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("signIn")}
          </Link>
        </div>
      </div>
    );
  }

  if (state === "forbidden") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminTitle")}</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {t("accessDenied")}
        </p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          {t("back")}
        </Link>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminTitle")}</h1>
        <p className="text-[rgb(var(--muted))]">{t("somethingWentWrong")}</p>
        {errorDetail && (
          <p className="mt-2 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2 font-mono text-sm text-[rgb(var(--muted))]">
            {errorDetail}
          </p>
        )}
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          {t("back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        {t("adminTitle")}
      </h1>

      {stats && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.merchants_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("merchants")}</p>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.approved_stores_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("approvedStores")}</p>
            <Link href="/admin/approvals" className="mt-1 block text-xs text-[rgb(var(--primary))] hover:underline">
              {t("view")}
            </Link>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.products_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("products")}</p>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.orders_today_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("ordersToday")}</p>
            <Link href="/admin/orders" className="mt-1 block text-xs text-[rgb(var(--primary))] hover:underline">
              {t("view")}
            </Link>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.pending_approvals_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("pendingApprovals")}</p>
            <Link href="/admin/approvals" className="mt-1 block text-xs text-[rgb(var(--primary))] hover:underline">
              {t("view")}
            </Link>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.pending_emails_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("pendingEmails")}</p>
            <Link href="/admin/email-outbox" className="mt-1 block text-xs text-[rgb(var(--primary))] hover:underline">
              {t("view")}
            </Link>
          </div>
          <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4 shadow-sm">
            <p className="text-2xl font-bold text-[rgb(var(--text))]">{stats.admin_unread_notifications_count}</p>
            <p className="text-sm text-[rgb(var(--muted))]">{t("unreadNotifications")}</p>
            <Link href="/notifications" className="mt-1 block text-xs text-[rgb(var(--primary))] hover:underline">
              {t("view")}
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <Link
          href="/admin/approvals"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("approvals")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("approvalsDesc")}
          </p>
        </Link>
        <Link
          href="/admin/stores"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("stores")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("storesDesc")}
          </p>
        </Link>
        <Link
          href="/admin/users"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("users")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("usersDesc")}
          </p>
        </Link>
        <Link
          href="/admin/merchants"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("merchantsSection")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("merchantsDesc")}
          </p>
        </Link>
        <Link
          href="/admin/finance"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("financeSection")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("financeDesc")}
          </p>
        </Link>
        <Link
          href="/admin/ledger"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("ledgerExplorer")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("ledgerDesc")}
          </p>
        </Link>
        <Link
          href="/admin/orders"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("ordersSection")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("ordersDesc")}
          </p>
        </Link>
        <Link
          href="/admin/payouts"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("payoutRequests")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("payoutRequestsDesc")}
          </p>
        </Link>
        <Link
          href="/admin/disputes"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("disputesSection")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("disputesDesc")}
          </p>
        </Link>
        <Link
          href="/admin/verification"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("verificationSection")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("verificationDesc")}
          </p>
        </Link>
        <Link
          href="/admin/policy"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("prohibitedPolicy")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("policyDesc")}
          </p>
        </Link>
        <Link
          href="/admin/email-outbox"
          className="block rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          <h2 className="text-lg font-semibold text-[rgb(var(--text))]">{t("emailOutbox")}</h2>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("emailOutboxDesc")}
          </p>
        </Link>
      </div>

      <Link href="/" className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline">
        {t("home")}
      </Link>
    </div>
  );
}
