import { isValidPasswordHash, verifyPassword } from "./password";
import type { AuthRole } from "./session";

export type AuthAccountKind = "admin" | "member";

export type AuthAccount = {
  id: string;
  kind: AuthAccountKind;
  name: string;
  email: string | null;
  username: string | null;
  passwordHash: string;
  role: AuthRole;
  active: boolean;
  memberId?: string;
  pendingVerification?: boolean;
};

export type PublicAuthAccount = Omit<
  AuthAccount,
  "passwordHash" | "active"
> & {
  initials: string;
  statusLabel: string;
};

export type AuthDirectory = {
  findAdmin(identifier: string): Promise<AuthAccount | null>;
  findMember(identifier: string): Promise<AuthAccount | null>;
};

export type LoginResult =
  | { status: "ok"; account: AuthAccount }
  | { status: "pending"; account: AuthAccount }
  | { status: "invalid" }
  | { status: "inactive" }
  | { status: "config_error" };

export function normalizeIdentifier(identifier: string): string {
  return identifier.trim().toLowerCase();
}

export function initialsFromName(name: string, fallback = "?"): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (words.length === 0) return fallback;
  return words.map((word) => word.charAt(0).toUpperCase()).join("");
}

export function toAuditAccountSnapshot(account: AuthAccount) {
  return {
    id: account.id,
    kind: account.kind,
    name: account.name,
    role: account.role,
  };
}

export function toPublicAuthAccount(account: AuthAccount): PublicAuthAccount {
  return {
    id: account.id,
    kind: account.kind,
    name: account.name,
    email: account.email,
    username: account.username,
    role: account.role,
    memberId: account.memberId,
    initials: initialsFromName(account.name),
    statusLabel: account.active ? "Aktif" : "Tidak aktif",
  };
}

/**
 * Login gabungan: Admin/Super Admin dicek lebih dulu, lalu Member.
 * Jika identifier cocok dengan Admin tetapi password salah, Member dengan
 * identifier yang sama tidak dicoba agar tidak terjadi fallback yang membingungkan.
 */
export async function loginWithDirectory(
  identifier: string,
  password: string,
  directory: AuthDirectory,
): Promise<LoginResult> {
  const normalized = normalizeIdentifier(identifier);
  if (!normalized || !password) return { status: "invalid" };

  const admin = await directory.findAdmin(normalized);
  if (admin) {
    if (!isValidPasswordHash(admin.passwordHash)) {
      return { status: "config_error" };
    }
    if (!verifyPassword(password, admin.passwordHash)) {
      return { status: "invalid" };
    }
    return admin.active
      ? { status: "ok", account: admin }
      : { status: "inactive" };
  }

  const member = await directory.findMember(normalized);
  if (!member) return { status: "invalid" };
  if (!isValidPasswordHash(member.passwordHash)) {
    return { status: "config_error" };
  }
  if (!verifyPassword(password, member.passwordHash)) {
    return { status: "invalid" };
  }

  if (member.active) return { status: "ok", account: member };
  if (member.pendingVerification && member.memberId) {
    return { status: "pending", account: member };
  }
  return { status: "inactive" };
}
