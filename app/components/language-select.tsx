"use client";

import { Label, ListBox, Select } from "@heroui/react";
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
      <Select
        className="flex-row flex-wrap items-center gap-2"
        value={locale}
        onChange={(value) => {
          const nextLocale = locales.find((supported) => supported === value);
          if (nextLocale && nextLocale !== locale && !isPending) execute({ locale: nextLocale });
        }}
      >
        <Label>{text.language}</Label>
        <Select.Trigger aria-busy={isPending} className="min-h-11">
          <Select.Value lang={locale} />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {locales.map((option) => (
              <ListBox.Item key={option} id={option} textValue={localeNames[option]}>
                <span lang={option}>{localeNames[option]}</span>
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {hasErrored && <p role="alert" className="text-sm">{text.languageError}</p>}
    </div>
  );
}
