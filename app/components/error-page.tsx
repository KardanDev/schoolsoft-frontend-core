"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { messages, type Locale } from "@/lib/i18n";
import { StatusPage } from "./status-page";

export type PageErrorProps = { error: Error; retry: () => void };

export function ErrorPage({ error, retry, locale }: PageErrorProps & { locale: Locale }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const text = messages[locale].states;
  return (
    <StatusPage locale={locale} title={text.unavailable} description={text.unavailableDetails}>
      <button type="button" className="cursor-pointer font-medium text-foreground underline underline-offset-4" onClick={retry}>
        {text.retry}
      </button>
    </StatusPage>
  );
}
