import { verifyPassword } from "./password";
import { isAdminRole, type AdminRole } from "./session";

type AdminAccount = {
  name: string;
  email: string | null;
  username: string | null;
  passwordHash: string;
  role: AdminRole;
};

export type AdminPublicAccount = Omit<AdminAccount, "passwordHash">;

export type AdminAuthResult =
  | { status: "ok"; account: AdminPublicAccount }
  | { status: "not_admin" }
  | { status: "invalid" }
  | { status: "config_error" };

function getAdminAccount(): AdminAccount | null {
  const name = process.env.ADMIN_NAME?.trim() || "Admin FCC";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase() || null;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim() || "";
  const role = process.env.ADMIN_ROLE?.trim() || "";

  if ((!email && !username) || !passwordHash || !isAdminRole(role)) {
    return null;
  }

  return { name, email, username, passwordHash, role };
}

export function authenticateAdmin(
  identifier: string,
  password: string,
): AdminAuthResult {
  const account = getAdminAccount();
  if (!account) return { status: "config_error" };

  const normalized = identifier.trim().toLowerCase();
  if (!normalized || !password) return { status: "invalid" };

  const matchesEmail = account.email !== null && account.email === normalized;
  const matchesUsername =
    account.username !== null && account.username === normalized;
  if (!matchesEmail && !matchesUsername) return { status: "not_admin" };

  if (!verifyPassword(password, account.passwordHash)) {
    return { status: "invalid" };
  }

  return {
    status: "ok",
    account: {
      name: account.name,
      email: account.email,
      username: account.username,
      role: account.role,
    },
  };
}
