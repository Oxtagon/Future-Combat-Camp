import { isAdminRole, isMemberRole, type AuthRole } from "./session";

export type PathAccess = "allow" | "login" | "forbidden";

type RoleBearer = { role: AuthRole | string } | null;

export function canAccessDashboard(session: RoleBearer): boolean {
  return Boolean(session && isAdminRole(session.role));
}

export function canAccessMember(session: RoleBearer): boolean {
  return Boolean(session && isMemberRole(session.role));
}

export function canAccessSuperAdmin(session: RoleBearer): boolean {
  return session?.role === "Super Admin";
}

/**
 * Aturan guard halaman:
 * - /dashboard dan sub-route: hanya Admin/Super Admin.
 * - /user dan sub-route: hanya Member.
 * - Tanpa sesi diarahkan ke login; sesi role lain ditolak.
 */
export function authorizePath(
  pathname: string,
  session: RoleBearer,
): PathAccess {
  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isMemberArea = pathname === "/user" || pathname.startsWith("/user/");

  if (isDashboard) {
    return canAccessDashboard(session) ? "allow" : "login";
  }

  if (isMemberArea) {
    if (!session) return "login";
    return canAccessMember(session) ? "allow" : "forbidden";
  }

  return "allow";
}
