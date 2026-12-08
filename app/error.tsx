"use client";

import { useBrowserLocale } from "@/lib/i18n/browser";
import { ErrorPage, type PageErrorProps } from "./components/error-page";

export default function ErrorBoundary(props: PageErrorProps) {
  return <ErrorPage {...props} locale={useBrowserLocale()} />;
}
