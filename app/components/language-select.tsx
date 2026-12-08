"use client";

import { useAction } from "next-safe-action/hooks";
import { localeNames, locales, messages, type Locale } from "@/lib/i18n";
import { localeChangedEvent } from "@/lib/i18n/browser";
import { setLanguage } from "../actions";

export function LanguageSelect({ locale }: { locale: Locale }) {
  const { execute, hasErrored, isPending } = useAction(setLanguage, {
    onSuccess: () => { window.dispatchEvent(new Event(localeChangedEvent)); },
  });
  const text = messages[locale];

  return (
    <div className="grid gap-2">
      <label className="flex items-center gap-2 text-sm">
        {text.language}
        <select value={locale} aria-busy={isPending}
          className="min-h-9 rounded-lg border border-muted bg-surface px-2 text-surface-foreground"
          onChange={(event) => {
            const value = event.currentTarget.value;
            const nextLocale = locales.find((supported) => supported === value);
            if (nextLocale && nextLocale !== locale && !isPending) execute({ locale: nextLocale });
          }}>
          {locales.map((option) => <option key={option} value={option} lang={option}>{localeNames[option]}</option>)}
        </select>
      </label>
      {hasErrored && <p role="alert" className="text-sm">{text.languageError}</p>}
    </div>
  );
}
