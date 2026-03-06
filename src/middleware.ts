import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getIronSession } from "iron-session";
import { getSessionOptions, type SessionData } from "@/lib/session";

/** Set to true to disable PIN auth; re-enable after HTTPS deployment. */
const AUTH_BYPASS = true;

const LOGIN_PATH = "/login";
const API_AUTH_PREFIX = "/api/auth";

export async function middleware(request: NextRequest) {
  if (AUTH_BYPASS) return NextResponse.next();

  const { pathname } = request.nextUrl;

  if (pathname === LOGIN_PATH) {
    const res = NextResponse.next();
    const session = await getIronSession<SessionData>(request, res, getSessionOptions());
    if (session.isLoggedIn && session.operatorId) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return res;
  }

  if (pathname.startsWith(API_AUTH_PREFIX)) {
    return NextResponse.next();
  }

  const res = NextResponse.next();
  const session = await getIronSession<SessionData>(request, res, getSessionOptions());

  if (!session.isLoggedIn || !session.operatorId) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
