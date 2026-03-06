import { ar } from "@/messages/ar";
import { en } from "@/messages/en";

export type Locale = "ar" | "en";

export const messages: Record<Locale, typeof ar | typeof en> = {
  ar,
  en,
};

export function getMessages(locale: Locale) {
  return messages[locale] ?? messages.ar;
}

export const defaultLocale: Locale = "ar";
