import { prisma } from "@/lib/db/prisma";
import type { AuthAccount, AuthDirectory } from "./accounts";
import { toAdminRoleLabel } from "./roles";

function mapAdmin(admin: {
  id: string;
  name: string;
  email: string | null;
  username: string | null;
  passwordHash: string;
  role: string;
  status: string;
}): AuthAccount {
  return {
    id: admin.id,
    kind: "admin",
    name: admin.name,
    email: admin.email,
    username: admin.username,
    passwordHash: admin.passwordHash,
    role: toAdminRoleLabel(admin.role),
    active: admin.status === "ACTIVE",
  };
}

function mapMember(account: {
  id: string;
  email: string | null;
  username: string | null;
  passwordHash: string;
  status: string;
  memberId: string;
  member: { id: string; name: string; status: string };
}): AuthAccount {
  return {
    id: account.id,
    kind: "member",
    name: account.member.name,
    email: account.email,
    username: account.username,
    passwordHash: account.passwordHash,
    role: "Member",
    active:
      account.status === "APPROVED" && account.member.status === "APPROVED",
    pendingVerification:
      account.status === "PENDING" && account.member.status === "PENDING",
    memberId: account.memberId,
  };
}

export async function findAdminAccountByIdentifier(
  identifier: string,
): Promise<AuthAccount | null> {
  const admin = await prisma.adminUser.findFirst({
    where: {
      OR: [
        { email: { equals: identifier, mode: "insensitive" } },
        { username: { equals: identifier, mode: "insensitive" } },
      ],
    },
  });

  return admin ? mapAdmin(admin) : null;
}

export async function findMemberAccountByIdentifier(
  identifier: string,
): Promise<AuthAccount | null> {
  const account = await prisma.memberAccount.findFirst({
    where: {
      OR: [
        { email: { equals: identifier, mode: "insensitive" } },
        { username: { equals: identifier, mode: "insensitive" } },
      ],
    },
    include: { member: true },
  });

  return account ? mapMember(account) : null;
}

export async function findAdminAccountById(
  id: string,
): Promise<AuthAccount | null> {
  const admin = await prisma.adminUser.findUnique({ where: { id } });
  return admin ? mapAdmin(admin) : null;
}

export async function findMemberAccountById(
  id: string,
): Promise<AuthAccount | null> {
  const account = await prisma.memberAccount.findUnique({
    where: { id },
    include: { member: true },
  });
  return account ? mapMember(account) : null;
}

export const databaseAuthDirectory: AuthDirectory = {
  findAdmin: findAdminAccountByIdentifier,
  findMember: findMemberAccountByIdentifier,
};
