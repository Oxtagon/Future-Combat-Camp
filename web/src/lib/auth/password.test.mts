import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";

const passwordHref = new URL("./password.ts", import.meta.url).href;

function createLegacyHash(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `scrypt:${salt.toString("base64url")}:${derived.toString("base64url")}`;
}

test("password di-hash Better Auth dan hanya cocok dengan password benar", async () => {
  const { hashPassword, verifyPassword, isValidPasswordHash } =
    await import(passwordHref);
  const hash = await hashPassword("Rahasia-123!");

  assert.match(hash, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(isValidPasswordHash(hash), true);
  assert.equal(await verifyPassword("Rahasia-123!", hash), true);
  assert.equal(await verifyPassword("salah", hash), false);
  assert.notEqual(await hashPassword("Rahasia-123!"), hash);
  assert.equal(await verifyPassword("Rahasia-123!", "password-biasa"), false);
  assert.equal(isValidPasswordHash("Rahasia-123!"), false);
});

test("hash scrypt lama tetap dapat diverifikasi sebagai jalur migrasi", async () => {
  const { verifyPassword, isLegacyPasswordHash, isBetterAuthPasswordHash } =
    await import(passwordHref);
  const legacy = createLegacyHash("rahasia-lama-123");

  assert.match(legacy, /^scrypt:/);
  assert.equal(isLegacyPasswordHash(legacy), true);
  assert.equal(isBetterAuthPasswordHash(legacy), false);
  assert.equal(await verifyPassword("rahasia-lama-123", legacy), true);
  assert.equal(await verifyPassword("salah", legacy), false);
  assert.equal(await verifyPassword("rahasia", "scrypt:rusak"), false);
});
