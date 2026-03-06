"use client";

import { useLocale } from "@/app/components/LocaleProvider";
import { authedFetch } from "@/lib/authed-fetch";
import Link from "next/link";
import { useEffect, useState } from "react";

type DisputeRow = {
  id: string;
  order_id: string;
  buyer_id: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type AdminDisputesResponse = {
  disputes: DisputeRow[];
};

const STATUS_OPTIONS = ["open", "investigating", "resolved", "rejected"] as const;
const STATUS_KEYS: Record<(typeof STATUS_OPTIONS)[number], string> = {
  open: "disputeStatusOpen",
  investigating: "disputeStatusInvestigating",
  resolved: "disputeStatusResolved",
  rejected: "disputeStatusRejected",
};

function shortId(id: string): string {
  if (!id || id.length < 8) return id;
  return id.slice(0, 8);
}

function refetchDisputes(
  setState: React.Dispatch<React.SetStateAction<"loading" | "loaded" | "unauthorized" | "forbidden" | "error">>,
  setData: React.Dispatch<React.SetStateAction<AdminDisputesResponse | null>>,
  setStatusById: React.Dispatch<React.SetStateAction<Record<string, string>>>
) {
  setState("loading");
  authedFetch("/api/admin/disputes")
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
      return res.json() as Promise<AdminDisputesResponse>;
    })
    .then((json) => {
      if (json) {
        setData(json);
        const next: Record<string, string> = {};
        (json.disputes ?? []).forEach((d) => {
          next[d.id] = d.status;
        });
        setStatusById(next);
        setState("loaded");
      }
    })
    .catch(() => setState("error"));
}

export default function AdminDisputesPage() {
  const { t } = useLocale();
  const [state, setState] = useState<
    "loading" | "loaded" | "unauthorized" | "forbidden" | "error"
  >("loading");
  const [data, setData] = useState<AdminDisputesResponse | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusById, setStatusById] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    authedFetch("/api/admin/disputes")
      .then((res) => {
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
          setState("error");
          return;
        }
        return res.json();
      })
      .then((json: AdminDisputesResponse | undefined) => {
        if (cancelled || json === undefined) return;
        setData(json);
        const initial: Record<string, string> = {};
        (json.disputes ?? []).forEach((d) => {
          initial[d.id] = d.status;
        });
        setStatusById(initial);
        setState("loaded");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateStatus = (id: string) => {
    const status = statusById[id] ?? "";
    if (!STATUS_OPTIONS.includes(status as (typeof STATUS_OPTIONS)[number])) return;
    setMessage(null);
    setUpdatingId(id);
    authedFetch("/api/admin/disputes/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        return { res, body };
      })
      .then(({ res, body }) => {
        if (res.ok && body?.success) {
          setMessage({ type: "success", text: t("statusUpdated") });
          refetchDisputes(setState, setData, setStatusById);
        } else {
          setMessage({ type: "error", text: (body?.error as string) || t("updateFailed") });
        }
      })
      .catch(() => setMessage({ type: "error", text: t("updateFailed") }))
      .finally(() => setUpdatingId(null));
  };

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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminDisputes")}</h1>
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
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminDisputes")}</h1>
        <p className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 text-[rgb(var(--muted))]">
          {t("accessDenied")}
        </p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("admin")}
          </Link>
          <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("home")}
          </Link>
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold text-[rgb(var(--text))]">{t("adminDisputes")}</h1>
        <p className="text-[rgb(var(--muted))]">{t("somethingWentWrong")}</p>
        <div className="mt-4 flex gap-4">
          <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("admin")}
          </Link>
          <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
            {t("home")}
          </Link>
        </div>
      </div>
    );
  }

  const disputes = data?.disputes ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-8 border-b border-[rgb(var(--border))]/60 pb-6 text-3xl font-bold tracking-tight text-[rgb(var(--text))]">
        {t("adminDisputes")}
      </h1>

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

      {disputes.length === 0 ? (
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-12 text-center shadow-sm">
          <p className="text-[rgb(var(--muted))]">{t("noDisputes")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] shadow-sm">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[rgb(var(--border))] bg-[rgb(var(--bg))]/50">
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("created")}</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("order")}</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("buyer")}</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("subject")}</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("status")}</th>
                <th className="px-4 py-3 font-semibold text-[rgb(var(--text))]">{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((d) => (
                <tr
                  key={d.id}
                  className="border-b border-[rgb(var(--border))]/60 last:border-b-0"
                >
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {d.created_at ? new Date(d.created_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(d.order_id)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[rgb(var(--muted))]">
                    {shortId(d.buyer_id)}
                  </td>
                  <td className="px-4 py-3 text-[rgb(var(--text))]">{d.subject}</td>
                  <td className="px-4 py-3 text-[rgb(var(--muted))]">
                    {STATUS_OPTIONS.includes(d.status as (typeof STATUS_OPTIONS)[number])
                      ? t(STATUS_KEYS[d.status as (typeof STATUS_OPTIONS)[number]])
                      : d.status}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={statusById[d.id] ?? d.status}
                        onChange={(e) =>
                          setStatusById((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-2 py-1.5 text-sm text-[rgb(var(--text))]"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {t(STATUS_KEYS[s])}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(d.id)}
                        disabled={!!updatingId}
                        className="rounded-md bg-[rgb(var(--primary))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50"
                      >
                        {updatingId === d.id ? "…" : t("update")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/admin" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          {t("admin")}
        </Link>
        <Link href="/admin/finance" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          {t("finance")}
        </Link>
        <Link href="/" className="text-sm font-medium text-[rgb(var(--primary))] hover:underline">
          {t("home")}
        </Link>
      </div>
    </div>
  );
}
