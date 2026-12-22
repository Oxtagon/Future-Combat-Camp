export const ADMIN_ROLE_LABELS = {
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
} as const;

export type DatabaseAdminRole = keyof typeof ADMIN_ROLE_LABELS;
export type AdminRoleLabel = (typeof ADMIN_ROLE_LABELS)[DatabaseAdminRole];

export function toAdminRoleLabel(role: string): AdminRoleLabel {
  return role === "SUPER_ADMIN" ? "Super Admin" : "Admin";
}
