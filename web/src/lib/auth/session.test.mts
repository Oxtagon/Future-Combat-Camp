import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const sessionHref = new URL("./session.ts", import.meta.url).href;
const SECRET = "test-session-secret-yang-panjangnya-lebih-dari-32-karakter";
const NOW = Date.UTC(2026, 11, 20, 10, 0, 0);

async function withSecret<T>(
  secret: string | undefined,
  run: () => Promise<T>,
): Promise<T> {
  const previous = process.env.SESSION_SECRET;
  if (secret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = secret;

  try {
    return await run();
  } finally {
    if (previous === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previous;
  }
}

function signToken(role: string, now = NOW) {
  const issuedAt = Math.floor(now / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub: "admin",
      role,
      iat: issuedAt,
      exp: issuedAt + 3600,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", SECRET)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

test("token sesi Admin dan Super Admin valid", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);

    for (const role of ["Admin", "Super Admin"]) {
      const token = session.createAdminSessionToken(role, NOW);
      assert.ok(token);
      const verified = session.verifyAdminSessionToken(token, NOW + 1000);
      assert.equal(verified?.role, role);
      assert.equal(verified?.sub, "admin");
      assert.equal(session.isAdminRole(verified?.role ?? ""), true);
    }
  });
});

test("token kedaluwarsa, diubah, atau secret pendek ditolak", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);
    const token = session.createAdminSessionToken("Admin", NOW);
    assert.ok(token);

    assert.equal(
      session.verifyAdminSessionToken(
        token,
        NOW + (session.ADMIN_SESSION_MAX_AGE + 1) * 1000,
      ),
      null,
    );

    const [payload, signature] = token.split(".");
    assert.equal(
      session.verifyAdminSessionToken(`${payload}x.${signature}`, NOW + 1000),
      null,
    );

    await withSecret("secret-pendek", async () => {
      assert.equal(session.verifyAdminSessionToken(token, NOW + 1000), null);
      assert.equal(session.createAdminSessionToken("Admin", NOW), null);
    });
  });
});

test("role Member bertanda tangan valid tetap bukan role admin", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);
    const token = signToken("Member");
    const verified = session.verifyAdminSessionToken(token, NOW + 1000);
    assert.equal(verified?.role, "Member");
    assert.equal(session.isAdminRole(verified?.role ?? ""), false);
  });
});
