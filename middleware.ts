import { NextResponse, type NextRequest } from "next/server";
import { deriveSessionCookieValue, sessionCookieName } from "@/lib/session";

const PUBLIC_PREFIXES = ["/_next", "/favicon.ico", "/api/health"];
const PUBLIC_PATHS = new Set(["/login"]);

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const sitePassword = process.env.SITE_PASSWORD;
  if (!sitePassword) {
    return NextResponse.next();
  }

  const cookie = request.cookies.get(sessionCookieName())?.value;
  const expected = await deriveSessionCookieValue(sitePassword);
  const ok = cookie === expected && cookie.length > 0;

  if (ok) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
