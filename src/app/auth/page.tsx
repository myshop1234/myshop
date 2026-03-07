"use client";

import { getSupabaseClient } from "@/lib/supabase-client-cached";
import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/app/components/LanguageSwitcher";
import { useLocale } from "@/app/components/LocaleProvider";

export default function AuthPage() {
  const { t } = useLocale();
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [sessionExists, setSessionExists] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [noSupabaseConfig, setNoSupabaseConfig] = useState(false);
  const [supabaseClient, setSupabaseClient] = useState<SupabaseClient | null>(null);

  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpLoading, setSignUpLoading] = useState(false);
  const [signUpMessage, setSignUpMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginMessage, setLoginMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [logoutLoading, setLogoutLoading] = useState(false);

  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;
    const init = async () => {
      const supabase = await getSupabaseClient();
      if (!supabase) {
        setNoSupabaseConfig(true);
        setAuthLoading(false);
        return;
      }
      setSupabaseClient(supabase);
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setSessionExists(!!session);
      setAuthLoading(false);
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setSessionExists(!!session);
      });
      subscription = data.subscription;
    };
    init();
    return () => subscription?.unsubscribe();
  }, []);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignUpMessage(null);
    const email = signUpEmail.trim();
    if (!email) {
      setSignUpMessage({ type: "error", text: t("emailRequired") });
      return;
    }
    if (signUpPassword.length < 6) {
      setSignUpMessage({ type: "error", text: t("passwordMinLength") });
      return;
    }
    if (!supabaseClient) {
      setSignUpMessage({ type: "error", text: t("supabaseNotConfigured") });
      return;
    }
    setSignUpLoading(true);
    try {
      const { data: signUpData, error } = await supabaseClient.auth.signUp({
        email,
        password: signUpPassword,
      });
      if (error) {
        const lower = error.message.toLowerCase();
        const text = lower.includes("rate limit") || lower.includes("rate_limit") ? t("tooManyAttempts") : error.message;
        setSignUpMessage({ type: "error", text });
        return;
      }
      if (signUpData.user && !signUpData.session) {
        setSignUpMessage({
          type: "success",
          text: t("checkEmailConfirm"),
        });
        return;
      }
      setSignUpMessage({ type: "success", text: t("signedUpRedirecting") });
      router.push("/");
      router.refresh();
    } catch (err) {
      setSignUpMessage({
        type: "error",
        text: err instanceof Error ? err.message : t("signUpFailed"),
      });
    } finally {
      setSignUpLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginMessage(null);
    const email = loginEmail.trim();
    if (!email) {
      setLoginMessage({ type: "error", text: t("emailRequired") });
      return;
    }
    if (loginPassword.length < 6) {
      setLoginMessage({ type: "error", text: t("passwordMinLength") });
      return;
    }
    if (!supabaseClient) {
      setLoginMessage({ type: "error", text: t("supabaseNotConfigured") });
      return;
    }
    setLoginLoading(true);
    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password: loginPassword,
      });
      if (error) {
        const lower = error.message.toLowerCase();
        const text = lower.includes("rate limit") || lower.includes("rate_limit") ? t("tooManyAttempts") : error.message;
        setLoginMessage({ type: "error", text });
        return;
      }
      setLoginMessage({ type: "success", text: t("signedInRedirecting") });
      router.push("/");
      router.refresh();
    } catch (err) {
      setLoginMessage({
        type: "error",
        text: err instanceof Error ? err.message : t("loginFailed"),
      });
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!supabaseClient) return;
    setLogoutLoading(true);
    try {
      await supabaseClient.auth.signOut();
      const { clearAuthedFetchTokenCache } = await import("@/lib/authed-fetch");
      clearAuthedFetchTokenCache();
    } finally {
      setLogoutLoading(false);
    }
  };

  const inputClass =
    "w-full min-h-[48px] rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))] px-4 py-3 text-base text-[rgb(var(--text))] placeholder:text-[rgb(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] disabled:opacity-50";
  const btnClass =
    "min-h-[48px] w-full rounded-xl bg-[rgb(var(--primary))] px-4 py-3 text-base font-semibold text-[rgb(var(--bg))] shadow-sm transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] focus:ring-offset-2 focus:ring-offset-[rgb(var(--bg))] disabled:opacity-50 sm:w-auto sm:min-w-[120px]";
  const cardClass =
    "rounded-2xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] p-5 shadow-sm sm:p-6";

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
        <p className="text-[rgb(var(--muted))]">{t("loading")}</p>
      </div>
    );
  }

  if (noSupabaseConfig) {
    return (
      <div className="mx-auto max-w-md px-4 py-8 sm:py-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
          <h1 className="text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-2xl">
            {t("authTitle")}
          </h1>
          <LanguageSwitcher />
        </div>
        <div className={cardClass}>
          <p className="text-sm text-[rgb(var(--muted))]">
            {t("supabaseNotConfigured")} Add <code className="rounded bg-[rgb(var(--border))]/50 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-[rgb(var(--border))]/50 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="rounded bg-[rgb(var(--border))]/50 px-1.5 py-0.5 text-xs">.env.local</code> and restart the dev server.
          </p>
        </div>
        <Link
          href="/"
          className="mt-5 flex min-h-[44px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 text-sm font-medium text-[rgb(var(--primary))] transition hover:bg-[rgb(var(--primary))]/10 sm:mt-6 sm:inline-flex sm:min-h-0"
        >
          {t("backToHome")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-md px-4 py-6 sm:py-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[rgb(var(--text))] sm:text-2xl">
            {t("authTitle")}
          </h1>
          <p className="mt-1 text-sm text-[rgb(var(--muted))]">
            {t("authSubtitle")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          {user && (
            <>
              <span className="hidden max-w-[140px] truncate text-sm text-[rgb(var(--muted))] sm:inline" title={user.email}>
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutLoading}
                className="min-h-[44px] rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--card))] px-3 py-2 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] disabled:opacity-50"
              >
                {logoutLoading ? "…" : t("logout")}
              </button>
            </>
          )}
        </div>
      </div>

      {!user ? (
        <div className="space-y-6 sm:space-y-8">
          <form className={cardClass} onSubmit={handleSignUp}>
            <h2 className="mb-1 text-lg font-semibold text-[rgb(var(--text))]">
              {t("signUp")}
            </h2>
            <p className="mb-4 text-xs text-[rgb(var(--muted))]">
              {t("signUpHelper")}
            </p>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-sm font-medium text-[rgb(var(--text))]"
                >
                  {t("email")}
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  disabled={signUpLoading}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-sm font-medium text-[rgb(var(--text))]"
                >
                  {t("password")}
                </label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  disabled={signUpLoading}
                  className={inputClass}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={signUpLoading}
              className={`mt-5 ${btnClass}`}
            >
              {signUpLoading ? t("loading") : t("signUpButton")}
            </button>
            {signUpMessage && (
              <div
                className={`mt-4 rounded-xl border px-3 py-2.5 text-sm ${
                  signUpMessage.type === "error"
                    ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
                    : "border-green-500/50 bg-green-500/10 font-medium text-green-700 dark:text-green-400"
                }`}
                role={signUpMessage.type === "error" ? "alert" : "status"}
              >
                {signUpMessage.text}
              </div>
            )}
          </form>

          <form className={cardClass} onSubmit={handleLogin}>
            <h2 className="mb-1 text-lg font-semibold text-[rgb(var(--text))]">
              {t("login")}
            </h2>
            <p className="mb-4 text-xs text-[rgb(var(--muted))]">
              {t("loginHelper")}
            </p>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-medium text-[rgb(var(--text))]"
                >
                  {t("email")}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  disabled={loginLoading}
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-[rgb(var(--text))]"
                >
                  {t("password")}
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={loginLoading}
                  className={inputClass}
                />
              </div>
            </div>
            <button type="submit" disabled={loginLoading} className={`mt-5 ${btnClass}`}>
              {loginLoading ? t("loading") : t("loginButton")}
            </button>
            {loginMessage && (
              <div
                className={`mt-4 rounded-xl border px-3 py-2.5 text-sm ${
                  loginMessage.type === "error"
                    ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
                    : "border-green-500/50 bg-green-500/10 font-medium text-green-700 dark:text-green-400"
                }`}
                role={loginMessage.type === "error" ? "alert" : "status"}
              >
                {loginMessage.text}
              </div>
            )}
          </form>
        </div>
      ) : (
        <div className={cardClass}>
          <p className="text-sm text-[rgb(var(--muted))]">
            Signed in as <span className="font-medium text-[rgb(var(--text))]">{user.email}</span>
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/merchant"
              className="min-h-[44px] flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/50 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
            >
              {t("myStoreMerchant")}
            </Link>
            <Link
              href="/merchant/onboarding"
              className="min-h-[44px] flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/50 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
            >
              {t("merchantOnboarding")}
            </Link>
            <Link
              href="/admin"
              className="min-h-[44px] flex items-center justify-center rounded-xl border border-[rgb(var(--border))]/80 bg-[rgb(var(--bg))]/50 px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/20 focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))]"
            >
              {t("adminDashboard")}
            </Link>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            className={`mt-5 ${btnClass}`}
          >
            {logoutLoading ? t("loading") : t("logout")}
          </button>
        </div>
      )}

      <Link
        href="/"
        className="mt-6 flex min-h-[44px] items-center justify-center rounded-xl border border-[rgb(var(--border))]/60 text-sm font-medium text-[rgb(var(--muted))] transition hover:border-[rgb(var(--border))] hover:text-[rgb(var(--text))] sm:inline-flex sm:min-h-0"
      >
        {t("backToHome")}
      </Link>
    </div>
  );
}
