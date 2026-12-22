import { NextResponse, type NextRequest } from "next/server";
import { authorizePath } from "@/lib/auth/access";
import {
  ADMIN_SESSION_COOKIE,
  MEMBER_SESSION_COOKIE,
  isAdminRole,
  isMemberRole,
  verifySessionToken,
} from "@/lib/auth/session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const adminCandidate = verifySessionToken(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
  );
  const adminSession =
    adminCandidate && isAdminRole(adminCandidate.role)
      ? adminCandidate
      : null;

  const memberCandidate = verifySessionToken(
    request.cookies.get(MEMBER_SESSION_COOKIE)?.value,
  );
  const memberSession =
    memberCandidate && isMemberRole(memberCandidate.role)
      ? memberCandidate
      : null;

  const isMemberArea =
    pathname === "/user" || pathname.startsWith("/user/");
  const session = isMemberArea
    ? (memberSession ?? adminSession)
    : (adminSession ?? memberSession);

  const access = authorizePath(pathname, session);
  if (access === "login") {
    return NextResponse.redirect(new URL("/login/member", request.url));
  }
  if (access === "forbidden") {
    return NextResponse.redirect(
      new URL(isMemberArea ? "/dashboard" : "/login/member", request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/user",
    "/user/:path*",
  ],
};
