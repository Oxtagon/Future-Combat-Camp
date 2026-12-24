import { scryptSync, timingSafeEqual } from "node:crypto";
import {
  hashPassword as hashPasswordBetterAuth,
  verifyPassword as verifyPasswordBetterAuth,
} from "better-auth/crypto";

const LEGACY_SALT_MIN_LENGTH = 16;
const BETTER_AUTH_HASH_PATTERN = /^[0-9a-f]{32}:[0-9a-f]{128}$/;

/**
 * Hash password memakai implementasi resmi Better Auth (scrypt).
 * Hash lama berformat `scrypt:salt:key` tetap diverifikasi untuk migrasi
 * akun yang sudah ada dan akan di-hash ulang setelah login berhasil.
 */
export async function hashPassword(password: string): Promise<string> {
  return hashPasswordBetterAuth(password);
}

export function isBetterAuthPasswordHash(storedHash: string): boolean {
  return BETTER_AUTH_HASH_PATTERN.test(storedHash);
}

export function isLegacyPasswordHash(storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  try {
    const salt = Buffer.from(parts[1], "base64url");
    const derived = Buffer.from(parts[2], "base64url");
    return (
      salt.length >= LEGACY_SALT_MIN_LENGTH &&
      salt.length <= 64 &&
      derived.length > 0 &&
      derived.length <= 128
    );
  } catch {
    return false;
  }
}

export function isValidPasswordHash(storedHash: string): boolean {
  return (
    isBetterAuthPasswordHash(storedHash) || isLegacyPasswordHash(storedHash)
  );
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (isBetterAuthPasswordHash(storedHash)) {
    try {
      return await verifyPasswordBetterAuth({ hash: storedHash, password });
    } catch {
      return false;
    }
  }

  if (!isLegacyPasswordHash(storedHash)) return false;

  const parts = storedHash.split(":");
  try {
    const salt = Buffer.from(parts[1], "base64url");
    const expected = Buffer.from(parts[2], "base64url");
    const actual = scryptSync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
