import { describe, expect, it } from "vitest";
import { redactSentryEvent } from "./sentry-privacy";

describe("Sentry privacy", () => {
  it("retains the request method and strips request credentials and verification URLs", () => {
    const event = redactSentryEvent({
      type: undefined,
      request: {
        method: "GET",
        headers: { cookie: "schoolsoft.session_token=test" },
        url: "https://school.example/api/auth/verify-email?token=test",
      },
    });
    expect(event.request).toEqual({ method: "GET" });
  });
});
