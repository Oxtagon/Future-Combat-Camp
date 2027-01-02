import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { mapUserToAuthAccount } from "@/lib/auth/accounts";
import { getAuth } from "@/lib/auth/auth";
import { accountAuditSnapshot, tryRecordAuditLog } from "@/lib/auth/audit";
import {
  hashPassword,
  isLegacyPasswordHash,
  isValidPasswordHash,
  verifyPassword,
} from "@/lib/auth/password";
import { copyAuthCookies } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

const AUTH_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  username: true,
  role: true,
  status: true,
  memberId: true,
  member: { select: { name: true, status: true } },
  coachId: true,
  coach: { select: { name: true, active: true } },
  accounts: {
    where: { providerId: "credential" },
    select: { id: true, password: true },
    take: 1,
  },
} satisfies Prisma.UserSelect;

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

  const normalized = identifier.trim().toLowerCase();

  try {
    const emailUser = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: "insensitive" } },
      select: AUTH_USER_SELECT,
    });
    const user =
      emailUser ??
      (await prisma.user.findFirst({
        where: { username: { equals: normalized, mode: "insensitive" } },
        select: AUTH_USER_SELECT,
      }));

    if (!user) {
      return jsonError("Username/Email atau kata sandi salah.", 401);
    }

    const credential = user.accounts[0];
    if (!credential?.password || !isValidPasswordHash(credential.password)) {
      console.error("Login gagal karena format hash password tidak dikenali.");
      return jsonError("Konfigurasi akun belum lengkap.", 503);
    }

    const account = mapUserToAuthAccount(user);
    if (!account) {
      return jsonError("Username/Email atau kata sandi salah.", 401);
    }

    if (account.pendingVerification && account.memberId) {
      if (!(await verifyPassword(password, credential.password))) {
        return jsonError("Username/Email atau kata sandi salah.", 401);
      }
      return NextResponse.json(
        {
          ok: false,
          code: "PENDING_VERIFICATION",
          error: "Akun belum diverifikasi.",
          redirectTo: `/login/register/status/${encodeURIComponent(account.memberId)}`,
        },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!account.active) {
      return jsonError("Username/Email atau kata sandi salah.", 401);
    }

    const useUsername = !emailUser && Boolean(user.username);
    const authResponse = useUsername
      ? await getAuth().api.signInUsername({
          body: {
            username: user.username ?? "",
            password,
            rememberMe: true,
          },
          headers: request.headers,
          asResponse: true,
        })
      : await getAuth().api.signInEmail({
          body: {
            email: user.email,
            password,
            rememberMe: true,
          },
          headers: request.headers,
          asResponse: true,
        });

    if (!authResponse.ok) {
      const status =
        authResponse.status === 401 || authResponse.status === 403 ? 401 : 503;
      return jsonError("Username/Email atau kata sandi salah.", status);
    }

    const response = NextResponse.json(
      {
        ok: true,
        role: account.role,
        redirectTo:
          account.kind === "admin"
            ? "/dashboard"
            : account.kind === "coach"
              ? "/coach"
              : "/user",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    copyAuthCookies(authResponse, response);

    if (isLegacyPasswordHash(credential.password)) {
      try {
        const rehashed = await hashPassword(password);
        await prisma.account.update({
          where: { id: credential.id },
          data: { password: rehashed },
        });
      } catch {
        console.error("Gagal memperbarui format hash password lama.");
      }
    }

    const actorType =
      account.kind === "admin"
        ? "ADMIN"
        : account.kind === "coach"
          ? "COACH"
          : "MEMBER";
    await tryRecordAuditLog({
      actorType,
      actorId: account.id,
      activity:
        account.kind === "admin"
          ? "ADMIN_LOGIN"
          : account.kind === "coach"
            ? "COACH_LOGIN"
            : "MEMBER_LOGIN",
      object: `User:${account.id}`,
      after: accountAuditSnapshot(account),
    });

    return response;
  } catch (error) {
    console.error(
      "Login gagal:",
      error instanceof Error ? error.message : "kesalahan tidak dikenal",
    );
    return jsonError("Layanan login belum tersedia.", 503);
  }
}
