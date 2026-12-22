import { NextResponse, type NextRequest } from "next/server";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import {
  MEMBER_SESSION_COOKIE,
  verifySessionToken,
  isMemberRole,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const session = verifySessionToken(
    request.cookies.get(MEMBER_SESSION_COOKIE)?.value,
  );

  if (session && isMemberRole(session.role)) {
    await tryRecordAuditLog({
      actorType: "MEMBER",
      actorId: session.sub,
      activity: "MEMBER_LOGOUT",
      object: `MemberAccount:${session.sub}`,
    });
  }

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set({
    name: MEMBER_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
