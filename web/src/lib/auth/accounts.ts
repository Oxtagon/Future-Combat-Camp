import {
  isAccountActive,
  toAuthRoleLabel,
  type AuthRole,
} from "./roles";

export type AuthAccountKind = "admin" | "member" | "coach";

export type AuthAccount = {
  id: string;
  kind: AuthAccountKind;
  name: string;
  email: string | null;
  username: string | null;
  role: AuthRole;
  active: boolean;
  memberId?: string;
  coachId?: string;
  pendingVerification?: boolean;
};

export type PublicAuthAccount = Omit<AuthAccount, "active"> & {
  initials: string;
  statusLabel: string;
};

export type AuthUserRecord = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: string;
  status: string;
  memberId: string | null;
  member: { name: string; status: string } | null;
  coachId?: string | null;
  coach?: { name: string; active: boolean } | null;
};

export function mapUserToAuthAccount(
  user: AuthUserRecord,
): AuthAccount | null {
  const role = toAuthRoleLabel(user.role);
  if (!role) return null;

  if (role === "Member") {
    const active = isAccountActive({
      role: user.role,
      status: user.status,
      member: user.member,
    });
    const pendingVerification =
      user.status === "PENDING" && user.member?.status === "PENDING";

    return {
      id: user.id,
      kind: "member",
      name: user.member?.name ?? user.name,
      email: user.email,
      username: user.username,
      role,
      active,
      ...(user.memberId ? { memberId: user.memberId } : {}),
      ...(pendingVerification ? { pendingVerification: true } : {}),
    };
  }

  if (role === "Coach") {
    const active = isAccountActive({
      role: user.role,
      status: user.status,
      coach: user.coach,
    });

    return {
      id: user.id,
      kind: "coach",
      name: user.coach?.name ?? user.name,
      email: user.email,
      username: user.username,
      role,
      active,
      ...(user.coachId ? { coachId: user.coachId } : {}),
    };
  }

  return {
    id: user.id,
    kind: "admin",
    name: user.name,
    email: user.email,
    username: user.username,
    role,
    active: user.status === "ACTIVE",
  };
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
