import * as Sentry from "@sentry/nextjs";
import { redactSentryEvent } from "./lib/sentry-privacy";

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
    beforeSend: redactSentryEvent,
    beforeBreadcrumb: (breadcrumb) =>
      ["fetch", "xhr", "navigation", "console"].includes(breadcrumb.category ?? "") ? null : breadcrumb,
  });
}
