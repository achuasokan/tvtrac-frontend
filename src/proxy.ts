import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_HINT_COOKIE } from "@/lib/sessionHint";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    const hasSession =
      request.cookies.has(SESSION_HINT_COOKIE) ||
      request.cookies.has("refreshToken") ||
      request.cookies.has("accessToken");

    if (hasSession) {
      return NextResponse.redirect(new URL("/discover", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|site.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};