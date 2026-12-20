import { NextRequest, NextResponse } from "next/server";
import { ORGANIZATION_HEADER } from "@/lib/organizations/context";

// Non-sensitive hint only: "1" when a Supabase session exists in the browser.
// The real session stays in localStorage; this cookie never grants access.
export const SESSION_HINT_COOKIE = "basoul.session";

export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname === "/" &&
    request.cookies.get(SESSION_HINT_COOKIE)?.value !== "1"
  ) {
    const welcome = request.nextUrl.clone();
    welcome.pathname = "/welcome";
    return NextResponse.redirect(welcome, 307);
  }
  const headers = new Headers(request.headers);
  headers.set("x-yosseuf-request-id", request.headers.get("x-yosseuf-request-id") ?? crypto.randomUUID());
  const organization = request.headers.get(ORGANIZATION_HEADER);
  if (organization) headers.set(ORGANIZATION_HEADER, organization);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/", "/api/platform/:path*", "/api/workspace/:path*", "/api/architecture/:path*"] };
