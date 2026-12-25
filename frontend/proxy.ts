import { NextResponse, type NextRequest } from "next/server";

const sessionCookieName = "__Host-workbasis-session";

export function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get(sessionCookieName)?.value);
  const { pathname } = request.nextUrl;
  const isPrivatePath = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isSignedOutPath = pathname === "/sign-in" || pathname === "/sign-up";

  if (isPrivatePath && !hasSession) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(signInUrl);
  }
  if (isSignedOutPath && hasSession) return NextResponse.redirect(new URL("/dashboard", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/sign-in", "/sign-up"] };
