import type { NextRequest } from "next/server";
import type { AuthAccount } from "./accounts";
import {
  findAdminAccountById,
  findMemberAccountById,
} from "./directory";
import {
  ADMIN_SESSION_COOKIE,
  MEMBER_SESSION_COOKIE,
  isAdminRole,
  isMemberRole,
  verifySessionToken,
  type AuthSession,
} from "./session";

export function getAdminSessionFromRequest(
  request: NextRequest,
): AuthSession | null {
  const session = verifySessionToken(
    request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
  );
  return session && isAdminRole(session.role) ? session : null;
}

export function getMemberSessionFromRequest(
  request: NextRequest,
): AuthSession | null {
  const session = verifySessionToken(
    request.cookies.get(MEMBER_SESSION_COOKIE)?.value,
  );
  return session && isMemberRole(session.role) ? session : null;
}

export async function getAdminAccountFromRequest(
  request: NextRequest,
): Promise<AuthAccount | null> {
  const session = getAdminSessionFromRequest(request);
  if (!session) return null;

  const account = await findAdminAccountById(session.sub);
  if (!account || !account.active || account.role !== session.role) return null;
  return account;
}

export async function getMemberAccountFromRequest(
  request: NextRequest,
): Promise<AuthAccount | null> {
  const session = getMemberSessionFromRequest(request);
  if (!session) return null;

  const account = await findMemberAccountById(session.sub);
  if (!account || !account.active || account.role !== session.role) return null;
  return account;
}
