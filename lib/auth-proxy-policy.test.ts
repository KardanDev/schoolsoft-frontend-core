import { describe, expect, it } from "vitest";
import { allowedAuthPath, authRedirect } from "./auth-proxy-policy";

describe("auth proxy policy", () => {
  it("exposes only the methods and routes used by the web app", () => {
    expect(allowedAuthPath("POST", ["sign-in", "email"])).toBe("sign-in/email");
    expect(allowedAuthPath("POST", ["sign-up", "email"])).toBeUndefined();
    expect(allowedAuthPath("GET", ["sign-in", "email"])).toBeUndefined();
    expect(allowedAuthPath("GET", ["get-session"])).toBeUndefined();
    expect(allowedAuthPath("POST", ["organization", "create"])).toBeUndefined();
    expect(allowedAuthPath("GET", ["..", "verify-email"])).toBeUndefined();
  });

  it("limits redirects to the configured web origin", () => {
    const origin = "https://school.example";
    expect(authRedirect("/?verified=true", origin)).toBe("https://school.example/?verified=true");
    expect(authRedirect("//other.example", origin)).toBeUndefined();
  });
});
