"use client";

import { useSyncExternalStore } from "react";
import { messages } from "@/lib/i18n";
import { useBrowserLocale } from "@/lib/i18n/browser";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function OfflineNotice() {
  const locale = useBrowserLocale();
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  if (isOnline) return null;

  return (
    <p lang={locale} role="status" className="border-b border-border bg-default px-5 py-2 text-center text-sm text-default-foreground">
      {messages[locale].states.offline}
    </p>
  );
}
