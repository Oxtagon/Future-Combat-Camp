import { NextResponse } from "next/server";
import { authenticateAdmin } from "@/lib/auth/admin";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
} from "@/lib/auth/session";

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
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

  const auth = authenticateAdmin(identifier, password);
  if (auth.status === "config_error") {
    return jsonError("Konfigurasi login belum lengkap.", 503);
  }
  if (auth.status === "invalid") {
    return jsonError("Username/Email atau kata sandi salah.", 401);
  }

  if (auth.status === "not_admin") {
    return NextResponse.json(
      { ok: true, role: "Member" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = createAdminSessionToken(auth.account.role);
  if (!token) {
    return jsonError("Konfigurasi login belum lengkap.", 503);
  }

  const response = NextResponse.json(
    { ok: true, role: auth.account.role },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });

  return response;
}
