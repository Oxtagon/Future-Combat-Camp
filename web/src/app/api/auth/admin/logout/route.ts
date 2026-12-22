import { NextResponse, type NextRequest } from "next/server";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import {
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const session = verifyAdminSessionToken(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
  );

  if (session) {
    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: session.sub,
      activity: "ADMIN_LOGOUT",
      object: `AdminUser:${session.sub}`,
    });
  }

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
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
