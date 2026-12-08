"use client";

import { useSyncExternalStore } from "react";
import { localeCookie, resolveLocale, type Locale } from "./index";

export const localeChangedEvent = "schoolsoft:locale-change";

function subscribe(callback: () => void) {
  window.addEventListener(localeChangedEvent, callback);
  return () => window.removeEventListener(localeChangedEvent, callback);
}

function browserLocale(): Locale {
  const prefix = `${localeCookie}=`;
  const preference = document.cookie.split(";").map((value) => value.trim())
    .find((value) => value.startsWith(prefix))?.slice(prefix.length);
  return resolveLocale(preference ?? document.querySelector("main[data-locale]")?.getAttribute("data-locale") ?? undefined);
}

export function useBrowserLocale() {
  return useSyncExternalStore<Locale>(subscribe, browserLocale, () => "en");
}
