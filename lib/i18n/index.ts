import { en } from "./messages/en";
import { ptPT } from "./messages/pt-PT";

export const locales = ["en", "pt-PT"] as const;
export type Locale = typeof locales[number];
export const localeCookie = "schoolsoft-locale";

export const localeNames: Record<Locale, string> = {
  en: "English",
  "pt-PT": "Português (Portugal)",
};

export const messages: Record<Locale, typeof en> = { en, "pt-PT": ptPT };

export function resolveLocale(value: string | undefined): Locale {
  return locales.find((locale) => locale === value) ?? "en";
}

export function formatDate(value: Date | number, locale: Locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(value);
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatSchoolRole(role: string, locale: Locale) {
  const roles = messages[locale].school.roles;
  return Object.hasOwn(roles, role) ? roles[role as keyof typeof roles] : role;
}
