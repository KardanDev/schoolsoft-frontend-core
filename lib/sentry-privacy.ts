import type { ErrorEvent } from "@sentry/nextjs";

export function redactSentryEvent(event: ErrorEvent) {
  if (event.request) {
    event.request = { method: event.request.method };
  }
  return event;
}
