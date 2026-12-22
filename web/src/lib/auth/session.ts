import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "fcc_admin_session";
export const MEMBER_SESSION_COOKIE = "fcc_member_session";
export const SESSION_MAX_AGE = 8 * 60 * 60;
/** @deprecated Gunakan SESSION_MAX_AGE untuk semua jenis sesi. */
export const ADMIN_SESSION_MAX_AGE = SESSION_MAX_AGE;

export const ADMIN_ROLES = ["Admin", "Super Admin"] as const;
export const AUTH_ROLES = ["Admin", "Super Admin", "Member"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AuthRole = (typeof AUTH_ROLES)[number];

export type AuthSession = {
  sub: string;
  role: AuthRole;
  iat: number;
  exp: number;
};

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) return null;
  return secret;
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function isAdminRole(role: string): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function isMemberRole(role: string): role is "Member" {
  return role === "Member";
}

export function isAuthRole(role: string): role is AuthRole {
  return (AUTH_ROLES as readonly string[]).includes(role);
}

export function getSessionCookieName(kind: "admin" | "member"): string {
  return kind === "admin" ? ADMIN_SESSION_COOKIE : MEMBER_SESSION_COOKIE;
}

export function createSessionToken(
  role: AuthRole,
  subject: string,
  now = Date.now(),
): string | null {
  const secret = getSessionSecret();
  if (!secret || !isAuthRole(role) || !subject.trim()) return null;

  const issuedAt = Math.floor(now / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: subject,
      role,
      iat: issuedAt,
      exp: issuedAt + SESSION_MAX_AGE,
    } satisfies AuthSession),
  ).toString("base64url");

  return `${payload}.${signPayload(payload, secret)}`;
}

export function verifySessionToken(
  token: string | null | undefined,
  now = Date.now(),
): AuthSession | null {
  const secret = getSessionSecret();
  if (!secret || !token || token.length > 4096) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expectedSignature = Buffer.from(signPayload(payload, secret));
  const providedSignature = Buffer.from(signature);
  if (
    expectedSignature.length !== providedSignature.length ||
    !timingSafeEqual(expectedSignature, providedSignature)
  ) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;
  const session = parsed as Partial<AuthSession>;
  const nowSeconds = Math.floor(now / 1000);

  if (
    typeof session.sub !== "string" ||
    !session.sub ||
    typeof session.role !== "string" ||
    !isAuthRole(session.role) ||
    typeof session.iat !== "number" ||
    !Number.isInteger(session.iat) ||
    typeof session.exp !== "number" ||
    !Number.isInteger(session.exp) ||
    session.exp <= nowSeconds ||
    session.iat > session.exp
  ) {
    return null;
  }

  return {
    sub: session.sub,
    role: session.role,
    iat: session.iat,
    exp: session.exp,
  };
}

// Kompatibilitas untuk pemanggil lama yang masih memakai helper Admin.
export function createAdminSessionToken(
  role: AdminRole,
  now = Date.now(),
  subject = "admin",
): string | null {
  return createSessionToken(role, subject, now);
}

export function verifyAdminSessionToken(
  token: string | null | undefined,
  now = Date.now(),
): AuthSession | null {
  const session = verifySessionToken(token, now);
  return session && isAdminRole(session.role) ? session : null;
}
