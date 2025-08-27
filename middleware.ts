// /middleware.ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const COOKIE = "onboardDone";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Gate /chat until the quiz is completed
  if (pathname.startsWith("/chat")) {
    const done = req.cookies.get(COOKIE)?.value === "1";
    if (!done) {
      const url = req.nextUrl.clone();
      url.pathname = "/onboard";
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  }

  // Tester route: clear cookie and go back to /onboard
  if (pathname === "/onboard/reset") {
    const res = NextResponse.redirect(new URL("/onboard", req.url));
    // Robust clear: overwrite with expired cookie (covers all paths/browsers)
    res.cookies.set(COOKIE, "", {
      path: "/",
      maxAge: 0,
      expires: new Date(0),
    });
    // Also call delete without options (type-safe for all Next versions)
    res.cookies.delete(COOKIE);
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/chat/:path*", "/onboard/reset"],
};
