import { NextResponse, type NextRequest } from "next/server";
import { authorizePath } from "@/lib/auth/access";
import { getSessionAccountFromRequest } from "@/lib/auth/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let account = null;

  try {
    account = await getSessionAccountFromRequest(request);
  } catch {
    account = null;
  }

  const access = authorizePath(pathname, account);
  if (access === "login") {
    return NextResponse.redirect(new URL("/login/member", request.url));
  }
  if (access === "forbidden") {
    const isMemberArea =
      pathname === "/user" || pathname.startsWith("/user/");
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
