import { NextResponse, type NextRequest } from "next/server";
import type { AuthAccount } from "@/lib/auth/accounts";
import {
  isAdminRole,
  isCoachRole,
  isMemberRole,
  isSuperAdminRole,
} from "@/lib/auth/roles";
import { getSessionAccountFromRequest } from "@/lib/auth/server";
import { ApiError, isNextPrerenderInterruption } from "./errors";
import { isRecord } from "./validation";

const NO_STORE = { "Cache-Control": "no-store" };

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status, headers: NO_STORE });
}

export function fail(error: unknown) {
  if (isNextPrerenderInterruption(error)) throw error;
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: NO_STORE },
    );
  }
  console.error("API error:", error instanceof Error ? error.message : error);
  return NextResponse.json(
    { error: "Layanan belum tersedia." },
    { status: 503, headers: NO_STORE },
  );
}

export async function jsonBody(request: NextRequest): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "Format JSON tidak valid.");
  }
  if (!isRecord(body)) {
    throw new ApiError(400, "Body harus berupa objek JSON.");
  }
  return body;
}

export async function requireAdmin(request: NextRequest): Promise<AuthAccount> {
  const account = await getSessionAccountFromRequest(request);
  if (!account) {
    throw new ApiError(401, "Silakan login terlebih dahulu.");
  }
  if (!isAdminRole(account.role)) {
    throw new ApiError(403, "Akses hanya untuk Admin.");
  }
  return account;
}

export async function requireSuperAdmin(
  request: NextRequest,
): Promise<AuthAccount> {
  const account = await requireAdmin(request);
  if (!isSuperAdminRole(account.role)) {
    throw new ApiError(403, "Akses hanya untuk Super Admin.");
  }
  return account;
}

export async function requireMember(request: NextRequest): Promise<AuthAccount & { memberId: string }> {
  const account = await getSessionAccountFromRequest(request);
  if (!account) {
    throw new ApiError(401, "Silakan login terlebih dahulu.");
  }
  if (!isMemberRole(account.role)) {
    throw new ApiError(403, "Akses hanya untuk Member.");
  }
  if (!account.memberId) {
    throw new ApiError(401, "Sesi tidak valid. Silakan login kembali.");
  }
  return { ...account, memberId: account.memberId };
}

export async function requireCoach(
  request: NextRequest,
): Promise<AuthAccount & { coachId: string }> {
  const account = await getSessionAccountFromRequest(request);
  if (!account) {
    throw new ApiError(401, "Silakan login terlebih dahulu.");
  }
  if (!isCoachRole(account.role)) {
    throw new ApiError(403, "Akses hanya untuk Coach.");
  }
  if (!account.coachId) {
    throw new ApiError(401, "Sesi tidak valid. Silakan login kembali.");
  }
  return { ...account, coachId: account.coachId };
}

export function queryParam(request: NextRequest, name: string): string | null {
  const value = request.nextUrl.searchParams.get(name);
  return value && value.trim() ? value.trim() : null;
}
