import { schoolOverviewSchema, schoolSubdomainSchema } from "@/lib/contracts";
import { schoolHost } from "@/lib/school-site";
import { backend } from "@/lib/server-api";

const headers = { "cache-control": "private, no-store" };

export async function GET(request: Request, context: { params: Promise<{ subdomain: string }> }) {
  const subdomain = schoolSubdomainSchema.safeParse((await context.params).subdomain);
  const school = schoolHost(request.headers.get("host"));
  if (!subdomain.success || (school && school.subdomain !== subdomain.data)) {
    return new Response(null, { status: 404, headers });
  }
  const upstream = await backend(`/v1/schools/${subdomain.data}/overview`, { incoming: request.headers });
  if (!upstream.ok) return new Response(null, { status: upstream.status, headers });
  return Response.json(schoolOverviewSchema.parse(await upstream.json()), { headers });
}
