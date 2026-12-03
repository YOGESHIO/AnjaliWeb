import { NextResponse, type NextRequest } from "next/server";

// Must match SESSION_COOKIE in src/lib/auth.ts
const COOKIE = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://") ? "__Host-aea_session" : "aea_session";

/**
 * Fast, optimistic guard for /admin: redirect to the login page when no session cookie
 * is present. Every admin page and action still validates the session server-side.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !req.cookies.get(COOKIE)) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
