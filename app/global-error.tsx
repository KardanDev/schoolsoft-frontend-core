"use client";

import { useBrowserLocale } from "@/lib/i18n/browser";
import { ErrorPage, type PageErrorProps } from "./components/error-page";
import "./globals.css";

export default function GlobalError(props: PageErrorProps) {
  const locale = useBrowserLocale();
  return (
    <html lang={locale}>
      <body className="bg-background text-foreground">
        <ErrorPage {...props} locale={locale} />
      </body>
    </html>
  );
}
