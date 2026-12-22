import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_LENGTH);
  const derived = scryptSync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

export function isValidPasswordHash(storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  try {
    const salt = Buffer.from(parts[1], "base64url");
    const derived = Buffer.from(parts[2], "base64url");
    return (
      salt.length >= SALT_LENGTH &&
      salt.length <= 64 &&
      derived.length > 0 &&
      derived.length <= 128
    );
  } catch {
    return false;
  }
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!isValidPasswordHash(storedHash)) return false;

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
