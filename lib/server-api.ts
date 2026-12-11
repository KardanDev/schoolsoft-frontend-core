import "server-only";
import { isIP } from "node:net";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { workspaceSchema } from "./contracts";

function readOrigin(key: "API_ORIGIN" | "WEB_ORIGIN", fallback: string) {
  const value = process.env[key] ?? fallback;
  const parsed = new URL(value);
  if (
    parsed.origin !== value ||
    !["http:", "https:"].includes(parsed.protocol) ||
    (process.env.VERCEL_ENV === "production" && (!process.env[key] || parsed.protocol !== "https:"))
  ) {
    throw new Error(`Invalid ${key}`);
  }
  return value;
}

export function webOrigin() {
  return readOrigin("WEB_ORIGIN", "http://localhost:3000");
}

export function authCookies(cookieHeader: string | null) {
  return cookieHeader?.split(";").map((cookie) => cookie.trim())
    .filter((cookie) => /^(?:__Secure-)?schoolsoft\.[a-zA-Z0-9_.-]+=/.test(cookie))
    .join("; ");
}

export async function hasSessionCookie() {
  const cookieStore = await cookies();
  return Boolean(cookieStore.get("schoolsoft.session_token")?.value ||
    cookieStore.get("__Secure-schoolsoft.session_token")?.value);
}

export async function backend(
  path: string,
  init: { method?: "GET" | "POST"; body?: string; incoming?: Headers } = {},
) {
  const apiOrigin = readOrigin("API_ORIGIN", "http://localhost:4000");
  const incoming = init.incoming ?? await headers();
  const outgoing = new Headers({ accept: "application/json", origin: webOrigin() });
  const cookie = authCookies(incoming.get("cookie"));
  if (cookie) outgoing.set("cookie", cookie);
  if (init.body !== undefined) outgoing.set("content-type", "application/json");
  const gatewayKey = process.env.API_GATEWAY_KEY;
  if (process.env.VERCEL_ENV === "production" && !gatewayKey) {
    throw new Error("Missing API_GATEWAY_KEY");
  }
  if (gatewayKey) outgoing.set("x-schoolsoft-gateway", gatewayKey);

  // Vercel overwrites this header at ingress. Local clients share a loopback bucket.
  const forwardedIp = process.env.VERCEL === "1" ? incoming.get("x-forwarded-for") : null;
  outgoing.set("x-schoolsoft-client-ip", forwardedIp && isIP(forwardedIp) ? forwardedIp : "127.0.0.1");

  return fetch(`${apiOrigin}${path}`, {
    method: init.method ?? "GET",
    body: init.body,
    headers: outgoing,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
}

export const getWorkspace = cache(async () => {
  const response = await backend("/v1/workspace");
  if (!response.ok) throw new Error("The SchoolSoft API could not load the workspace");
  return workspaceSchema.parse(await response.json());
});
