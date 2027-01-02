import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { mapUserToAuthAccount, type AuthAccount } from "./accounts";
import { getAuth } from "./auth";

const ACCOUNT_SELECT = {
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
} as const;

export async function getSessionAccountFromRequest(
  request: NextRequest,
): Promise<AuthAccount | null> {
  const session = await getAuth().api.getSession({
    headers: request.headers,
  });
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: ACCOUNT_SELECT,
  });
  if (!user) return null;

  const account = mapUserToAuthAccount(user);
  return account?.active ? account : null;
}

export function copyAuthCookies(
  source: Response,
  target: NextResponse,
): void {
  const headers = source.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [headers.get("set-cookie")].filter((value): value is string =>
          Boolean(value),
        );

  for (const cookie of cookies) {
    target.headers.append("set-cookie", cookie);
  }
}
