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
    "mb-4 w-full rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--bg))] px-3 py-2.5 text-sm text-[rgb(var(--text))] focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ring))] disabled:opacity-50";
  const btnClass =
    "rounded-md bg-[rgb(var(--primary))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--bg))] transition hover:opacity-90 disabled:opacity-50";
  const cardClass =
    "rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm";

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <p className="text-[rgb(var(--muted))]">{t("loading")}</p>
      </div>
    );
  }

  if (noSupabaseConfig) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="border-b border-[rgb(var(--border))]/60 pb-4 text-2xl font-bold tracking-tight text-[rgb(var(--text))]">
            {t("authTitle")}
          </h1>
          <LanguageSwitcher />
        </div>
        <div className="rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-6 shadow-sm">
          <p className="text-[rgb(var(--muted))]">
            {t("supabaseNotConfigured")} Add <code className="rounded bg-[rgb(var(--border))] px-1.5 py-0.5 text-sm">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-[rgb(var(--border))] px-1.5 py-0.5 text-sm">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
            <code className="rounded bg-[rgb(var(--border))] px-1.5 py-0.5 text-sm">.env.local</code> and restart the dev server.
          </p>
        </div>
        <Link
          href="/"
          className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
        >
          {t("backToHome")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="border-b border-[rgb(var(--border))]/60 pb-4 text-2xl font-bold tracking-tight text-[rgb(var(--text))]">
          {t("authTitle")}
        </h1>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          {user && (
            <>
              <span className="text-sm text-[rgb(var(--muted))]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutLoading}
                className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-3 py-1.5 text-sm font-medium text-[rgb(var(--text))] transition hover:opacity-90 disabled:opacity-50"
              >
                {logoutLoading ? "…" : t("logout")}
              </button>
            </>
          )}
        </div>
      </div>

      {!user ? (
        <div className="space-y-8">
          <form className={cardClass} onSubmit={handleSignUp}>
            <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">
              {t("signUp")}
            </h2>
            <label
              htmlFor="signup-email"
              className="mb-2 block text-sm font-medium text-[rgb(var(--text))]"
            >
              {t("email")}
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={signUpEmail}
              onChange={(e) => setSignUpEmail(e.target.value)}
              disabled={signUpLoading}
              className={inputClass}
            />
            <label
              htmlFor="signup-password"
              className="mb-2 block text-sm font-medium text-[rgb(var(--text))]"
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
            <button
              type="submit"
              disabled={signUpLoading}
              className={btnClass}
            >
              {signUpLoading ? "…" : t("signUpButton")}
            </button>
            {signUpMessage && (
              <p
                className={`mt-3 text-sm ${
                  signUpMessage.type === "error"
                    ? "text-red-600"
                    : "font-medium text-green-600"
                }`}
                role={signUpMessage.type === "error" ? "alert" : "status"}
              >
                {signUpMessage.text}
              </p>
            )}
          </form>

          <form className={cardClass} onSubmit={handleLogin}>
            <h2 className="mb-4 text-lg font-semibold text-[rgb(var(--text))]">
              {t("login")}
            </h2>
            <label
              htmlFor="login-email"
              className="mb-2 block text-sm font-medium text-[rgb(var(--text))]"
            >
              {t("email")}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              disabled={loginLoading}
              className={inputClass}
            />
            <label
              htmlFor="login-password"
              className="mb-2 block text-sm font-medium text-[rgb(var(--text))]"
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
            <button type="submit" disabled={loginLoading} className={btnClass}>
              {loginLoading ? "…" : t("loginButton")}
            </button>
            {loginMessage && (
              <p
                className={`mt-3 text-sm ${
                  loginMessage.type === "error"
                    ? "text-red-600"
                    : "font-medium text-green-600"
                }`}
                role={loginMessage.type === "error" ? "alert" : "status"}
              >
                {loginMessage.text}
              </p>
            )}
          </form>
        </div>
      ) : (
        <div className={cardClass}>
          <p className="text-[rgb(var(--muted))]">
            You are signed in as {user.email}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/merchant"
              className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              {t("myStoreMerchant")}
            </Link>
            <Link
              href="/merchant/onboarding"
              className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              {t("merchantOnboarding")}
            </Link>
            <Link
              href="/admin"
              className="rounded-md border border-[rgb(var(--border))] bg-[rgb(var(--card))] px-4 py-2.5 text-sm font-medium text-[rgb(var(--text))] transition hover:bg-[rgb(var(--border))]/30"
            >
              {t("adminDashboard")}
            </Link>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            className={`mt-4 ${btnClass}`}
          >
            {logoutLoading ? "…" : t("logout")}
          </button>
        </div>
      )}

      {sessionExists !== null && (
        <p className="mt-4 text-xs text-[rgb(var(--muted))]" aria-hidden="true">
          Session: {sessionExists ? "yes" : "no"}
        </p>
      )}

      <Link
        href="/"
        className="mt-6 inline-block text-sm font-medium text-[rgb(var(--primary))] hover:underline"
      >
        {t("backToHome")}
      </Link>
    </div>
  );
}
