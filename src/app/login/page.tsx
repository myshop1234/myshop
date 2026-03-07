"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale } from "../components/LocaleProvider";

function LoginForm() {
  const { t } = useLocale();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "/";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      router.push(from);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 bg-[rgb(var(--bg))] text-[rgb(var(--text))]">
      <div className="w-full max-w-sm rounded-2xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] p-6 shadow-sm sm:p-8">
        <h1 className="text-center text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-2xl">
          {t("loginTitle")}
        </h1>
        <p className="mt-2 text-center text-sm text-[rgb(var(--muted))]">
          {t("enterPin")}
        </p>
        <p className="mt-1 text-center text-xs text-[rgb(var(--muted))]/80">
          {t("loginTrustLine")}
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            placeholder="PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            className="w-full min-h-[48px] rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))] px-4 py-3 text-center text-lg tracking-[0.5em] text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] disabled:opacity-50"
            disabled={loading}
            autoFocus
          />
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-500/50 bg-red-500/10 px-3 py-2.5 text-center text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </div>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-[rgb(var(--primary))] py-3 text-base font-semibold text-[rgb(var(--bg))] shadow-sm transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] disabled:opacity-50"
          >
            {loading ? t("signingIn") : t("signIn")}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-[rgb(var(--bg))] text-[rgb(var(--text))]">
        <p className="text-sm text-[rgb(var(--muted))]">Loading…</p>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
