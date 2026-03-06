"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getMessages, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "myshop-locale";

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "ar";
  const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
  if (stored === "ar" || stored === "en") return stored;
  return "ar";
}

function applyLocale(locale: Locale) {
  const root = document.documentElement;
  root.setAttribute("lang", locale);
  root.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
}

type TFunction = (key: string, ...args: unknown[]) => string;

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TFunction;
  dir: "ltr" | "rtl";
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");

  useEffect(() => {
    const initial = getInitialLocale();
    setLocaleState(initial);
    applyLocale(initial);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyLocale(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  }, []);

  const t = useCallback<TFunction>(
    (key, ...args) => {
      const messages = getMessages(locale) as Record<string, unknown>;
      const msg = messages[key];
      if (typeof msg === "function") return (msg as (...a: unknown[]) => string)(...args);
      return (msg as string) ?? String(key);
    },
    [locale]
  );

  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t, dir }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
