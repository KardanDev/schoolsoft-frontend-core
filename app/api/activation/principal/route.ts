import { principalActivationInput, principalActivationSchoolPath } from "@/lib/contracts";
import { backend, webOrigin } from "@/lib/server-api";

const privateResponse = { "cache-control": "private, no-store" };
const activationErrors = new Set([400, 404, 409, 410, 429]);

function emptyResponse(status: number) {
  return new Response(null, { status, headers: privateResponse });
}

export async function POST(request: Request) {
  const origin = webOrigin();
  if (request.headers.get("origin") !== origin) return emptyResponse(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return emptyResponse(400);
  }

  const body = await request.text();
  if (new TextEncoder().encode(body).length > 4096) return emptyResponse(413);
  const input = principalActivationInput.safeParse(parseBody(body));
  if (!input.success) return emptyResponse(400);

  // Activation is anonymous. Retain the ingress headers used to determine the client IP.
  const incoming = new Headers(request.headers);
  incoming.delete("cookie");
  try {
    const upstream = await backend("/v1/activation/principal", {
      method: "POST",
      body: JSON.stringify(input.data),
      incoming,
    });
    if (activationErrors.has(upstream.status)) return emptyResponse(upstream.status);
    if (upstream.status !== 200) return emptyResponse(502);

    const result = await upstream.json();
    const schoolPath = principalActivationSchoolPath(result?.schoolUrl, origin);
    if (!schoolPath) return emptyResponse(502);
    return Response.json({ schoolUrl: new URL(schoolPath, origin).href }, { headers: privateResponse });
  } catch {
    return emptyResponse(502);
  }
}

function parseBody(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}
