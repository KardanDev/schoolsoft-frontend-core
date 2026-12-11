import { allowedAuthPath, authRedirect } from "@/lib/auth-proxy-policy";
import { schoolHost } from "@/lib/school-site";
import { backend, webOrigin } from "@/lib/server-api";

const privateResponse = { "cache-control": "private, no-store" };
type Context = { params: Promise<{ path: string[] }> };

async function forward(method: "GET" | "POST", request: Request, context: Context) {
  const route = allowedAuthPath(method, (await context.params).path);
  if (!route) return new Response(null, { status: 404, headers: privateResponse });

  const origin = webOrigin();
  const school = schoolHost(request.headers.get("host"), origin);
  const requestOrigin = school?.origin ?? origin;
  if (method === "POST" && request.headers.get("origin") !== requestOrigin) {
    return new Response(null, { status: 403, headers: privateResponse });
  }

  const body = method === "POST" ? await request.text() : undefined;
  if (body && new TextEncoder().encode(body).length > 32_768) {
    return new Response(null, { status: 413, headers: privateResponse });
  }
  if (school && route === "sign-in/email") {
    const summary = await backend(`/v1/schools/${school.subdomain}`, { incoming: request.headers });
    if (!summary.ok) {
      return new Response(null, { status: summary.status, headers: privateResponse });
    }
  }
  const search = method === "GET" ? new URL(request.url).search : "";
  const upstream = await backend(`/api/auth/${route}${search}`, {
    method, body, incoming: request.headers,
  });
  const responseHeaders = new Headers(privateResponse);
  for (const key of ["content-type", "retry-after"]) {
    const value = upstream.headers.get(key);
    if (value) responseHeaders.set(key, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("set-cookie", cookie);
  const location = upstream.headers.get("location");
  if (location) {
    const redirect = authRedirect(location, origin);
    if (!redirect) return new Response(null, { status: 502, headers: privateResponse });
    responseHeaders.set("location", redirect);
  }
  if (method === "POST") {
    responseHeaders.set("content-type", "application/json");
    const result = upstream.ok ? null : await upstream.json().catch(() => null);
    return Response.json(
      upstream.ok ? { ok: true } : { code: result?.code === "EMAIL_NOT_VERIFIED" ? "EMAIL_NOT_VERIFIED" : "AUTH_ERROR" },
      { status: upstream.status, headers: responseHeaders },
    );
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export function GET(request: Request, context: Context) {
  return forward("GET", request, context);
}

export function POST(request: Request, context: Context) {
  return forward("POST", request, context);
}
