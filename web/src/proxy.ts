import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  isAdminRole,
  verifyAdminSessionToken,
} from "@/lib/auth/session";

export function proxy(request: NextRequest) {
  const session = verifyAdminSessionToken(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
  );

  if (!session || !isAdminRole(session.role)) {
    return NextResponse.redirect(new URL("/login/member", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*"],
};
