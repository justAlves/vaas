import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/sign-up" ||
    /^\/(en|pt)\/(login|sign-up)$/.test(pathname);

  const isDashboard =
    pathname.startsWith("/dashboard") ||
    /^\/(en|pt)\/dashboard/.test(pathname);

  // Redirect unauthenticated users away from protected pages
  // NOTE: This is an optimistic check — real auth validation happens inside each page
  if (isDashboard && !sessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Redirect authenticated users away from auth pages
  if (isAuthPage && sessionCookie) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
