import { NextResponse, type NextRequest } from "next/server";
import { schoolHost } from "@/lib/school-site";

export function proxy(request: NextRequest) {
  const school = schoolHost(request.headers.get("host"));
  if (!school) return;
  if (request.nextUrl.pathname !== "/") {
    const home = new URL(request.nextUrl.pathname, process.env.WEB_ORIGIN ?? "http://localhost:3000");
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.redirect(home);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/s/${school.subdomain}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/", "/org/:path*", "/api/organizations/:path*"] };
