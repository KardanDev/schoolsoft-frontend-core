import * as Sentry from "@sentry/nextjs";
import { redactSentryEvent } from "./lib/sentry-privacy";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
