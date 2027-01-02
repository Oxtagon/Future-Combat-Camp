export const ADMIN_ROLE_LABELS = {
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
} as const;

export type DatabaseAdminRole = keyof typeof ADMIN_ROLE_LABELS;
export type AdminRoleLabel = (typeof ADMIN_ROLE_LABELS)[DatabaseAdminRole];

export const AUTH_ROLES = ["Admin", "Super Admin", "Member", "Coach"] as const;
export type AuthRole = (typeof AUTH_ROLES)[number];

export function toAdminRoleLabel(role: string): AdminRoleLabel {
  return role === "SUPER_ADMIN" ? "Super Admin" : "Admin";
}

export function toAuthRoleLabel(role: string): AuthRole | null {
  if (role === "SUPER_ADMIN") return "Super Admin";
  if (role === "ADMIN") return "Admin";
  if (role === "MEMBER") return "Member";
  if (role === "COACH") return "Coach";
  return null;
}

export function isAdminRole(role: string): role is
  | (typeof ADMIN_ROLE_LABELS)[DatabaseAdminRole] {
  return role === "Admin" || role === "Super Admin";
}

export function isMemberRole(role: string): role is "Member" {
  return role === "Member";
}

export function isCoachRole(role: string): role is "Coach" {
  return role === "Coach";
}

export function isSuperAdminRole(role: string): boolean {
  return role === "Super Admin";
}

export function isAccountActive(account: {
  role: string;
  status: string;
  member?: { status: string } | null;
  coach?: { active: boolean } | null;
}): boolean {
  if (account.role === "MEMBER") {
    return (
      account.status === "APPROVED" &&
      account.member?.status === "APPROVED"
    );
  }
  if (account.role === "COACH") {
    return account.status === "ACTIVE" && account.coach?.active === true;
  }
  if (account.role === "ADMIN" || account.role === "SUPER_ADMIN") {
    return account.status === "ACTIVE";
  }
  return false;
}
