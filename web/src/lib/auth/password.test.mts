import test from "node:test";
import assert from "node:assert/strict";

const passwordHref = new URL("./password.ts", import.meta.url).href;

test("password di-hash scrypt dan hanya cocok dengan password benar", async () => {
  const { hashPassword, verifyPassword } = await import(passwordHref);
  const hash = hashPassword("Rahasia-123!");

  assert.match(hash, /^scrypt:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/);
  assert.equal(verifyPassword("Rahasia-123!", hash), true);
  assert.equal(verifyPassword("salah", hash), false);
  assert.notEqual(hashPassword("Rahasia-123!"), hash);
  assert.equal(verifyPassword("Rahasia-123!", "password-biasa"), false);
});
