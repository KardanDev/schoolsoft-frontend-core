import "server-only";
import * as Sentry from "@sentry/nextjs";
import { createSafeActionClient } from "next-safe-action";

export const actionClient = createSafeActionClient({
  handleServerError(error) {
    Sentry.captureException(error);
    return "SchoolSoft is temporarily unavailable. Try again shortly.";
  },
});
