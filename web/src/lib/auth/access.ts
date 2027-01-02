import { isAdminRole, isCoachRole, isMemberRole, type AuthRole } from "./roles";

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

export function canAccessCoach(session: RoleBearer): boolean {
  return Boolean(session && isCoachRole(session.role));
}

/**
 * Aturan guard halaman:
 * - /dashboard dan sub-route: hanya Admin/Super Admin.
 * - /user dan sub-route: hanya Member.
 * - /coach dan sub-route: hanya Coach.
 * - Tanpa sesi diarahkan ke login; sesi role lain ditolak.
 */
export function authorizePath(
  pathname: string,
  session: RoleBearer,
): PathAccess {
  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isMemberArea = pathname === "/user" || pathname.startsWith("/user/");
  const isCoachArea = pathname === "/coach" || pathname.startsWith("/coach/");

  if (isDashboard) {
    return canAccessDashboard(session) ? "allow" : "login";
  }

  if (isMemberArea) {
    if (!session) return "login";
    return canAccessMember(session) ? "allow" : "forbidden";
  }

  if (isCoachArea) {
    if (!session) return "login";
    return canAccessCoach(session) ? "allow" : "forbidden";
  }

  return "allow";
}
