import { NextResponse } from "next/server";
import { loginWithDirectory } from "@/lib/auth/accounts";
import { accountAuditSnapshot, tryRecordAuditLog } from "@/lib/auth/audit";
import { databaseAuthDirectory } from "@/lib/auth/directory";
import {
  ADMIN_SESSION_COOKIE,
  MEMBER_SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  getSessionCookieName,
} from "@/lib/auth/session";

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function setSessionCookie(
  response: NextResponse,
  name: string,
  value: string,
  maxAge: number,
) {
  response.cookies.set({
    name,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
    ...(maxAge === 0 ? { expires: new Date(0) } : {}),
  });
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Permintaan tidak valid.", 400);
  }

  if (!payload || typeof payload !== "object") {
    return jsonError("Permintaan tidak valid.", 400);
  }

  const { identifier, password } = payload as {
    identifier?: unknown;
    password?: unknown;
  };

  if (
    typeof identifier !== "string" ||
    typeof password !== "string" ||
    !identifier.trim() ||
    !password
  ) {
    return jsonError("Username/Email dan kata sandi wajib diisi.", 400);
  }

  let auth;
  try {
    auth = await loginWithDirectory(identifier, password, databaseAuthDirectory);
  } catch {
    console.error("Login gagal karena kesalahan database.");
    return jsonError("Layanan login belum tersedia.", 503);
  }

  if (auth.status === "config_error") {
    console.error("Login gagal karena format hash password tidak dikenali.");
    return jsonError("Konfigurasi akun belum lengkap.", 503);
  }
  if (auth.status === "pending" && auth.account.memberId) {
    return NextResponse.json(
      {
        ok: false,
        code: "PENDING_VERIFICATION",
        error: "Akun belum diverifikasi.",
        redirectTo: `/login/register/status/${encodeURIComponent(auth.account.memberId)}`,
      },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (auth.status !== "ok") {
    return jsonError("Username/Email atau kata sandi salah.", 401);
  }

  const { account } = auth;
  const token = createSessionToken(account.role, account.id);
  if (!token) {
    return jsonError("Konfigurasi sesi belum lengkap.", 503);
  }

  const response = NextResponse.json(
    {
      ok: true,
      role: account.role,
      redirectTo: account.kind === "admin" ? "/dashboard" : "/user",
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  setSessionCookie(
    response,
    getSessionCookieName(account.kind),
    token,
    SESSION_MAX_AGE,
  );
  setSessionCookie(
    response,
    account.kind === "admin"
      ? MEMBER_SESSION_COOKIE
      : ADMIN_SESSION_COOKIE,
    "",
    0,
  );

  await tryRecordAuditLog({
    actorType: account.kind === "admin" ? "ADMIN" : "MEMBER",
    actorId: account.id,
    activity: account.kind === "admin" ? "ADMIN_LOGIN" : "MEMBER_LOGIN",
    object: `${account.kind === "admin" ? "AdminUser" : "MemberAccount"}:${account.id}`,
    after: accountAuditSnapshot(account),
  });

  return response;
}
