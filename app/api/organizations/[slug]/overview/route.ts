import { overviewSchema, slugSchema } from "@/lib/contracts";
import { backend } from "@/lib/server-api";

const headers = { "cache-control": "private, no-store" };

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const slug = slugSchema.safeParse((await context.params).slug);
  if (!slug.success) return new Response(null, { status: 404, headers });

  const upstream = await backend(`/v1/organizations/${slug.data}/overview`, { incoming: request.headers });
  if (!upstream.ok) return new Response(null, { status: upstream.status, headers });
  return Response.json(overviewSchema.parse(await upstream.json()), { headers });
}
