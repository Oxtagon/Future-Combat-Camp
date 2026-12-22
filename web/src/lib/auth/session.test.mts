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

function signToken(
  role: string,
  sub = "account-id",
  now = NOW,
) {
  const issuedAt = Math.floor(now / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      sub,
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

test("token sesi Admin, Super Admin, dan Member valid dengan subject akun", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);

    for (const role of ["Admin", "Super Admin", "Member"]) {
      const token = session.createSessionToken(role, "akun-123", NOW);
      assert.ok(token);
      const verified = session.verifySessionToken(token, NOW + 1000);
      assert.equal(verified?.role, role);
      assert.equal(verified?.sub, "akun-123");
    }

    const adminToken = session.createSessionToken("Admin", "admin-1", NOW);
    assert.equal(session.verifyAdminSessionToken(adminToken, NOW + 1000)?.sub, "admin-1");

    const memberToken = session.createSessionToken("Member", "member-1", NOW);
    assert.equal(session.verifyAdminSessionToken(memberToken, NOW + 1000), null);
    assert.equal(session.verifySessionToken(memberToken, NOW + 1000)?.role, "Member");
  });
});

test("token kedaluwarsa, diubah, atau secret pendek ditolak", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);
    const token = session.createSessionToken("Admin", "admin-1", NOW);
    assert.ok(token);

    assert.equal(
      session.verifySessionToken(
        token,
        NOW + (session.SESSION_MAX_AGE + 1) * 1000,
      ),
      null,
    );

    const [payload, signature] = token.split(".");
    assert.equal(
      session.verifySessionToken(`${payload}x.${signature}`, NOW + 1000),
      null,
    );

    await withSecret("secret-pendek", async () => {
      assert.equal(session.verifySessionToken(token, NOW + 1000), null);
      assert.equal(session.createSessionToken("Admin", "admin-1", NOW), null);
    });
  });
});

test("role Member bertanda tangan valid diterima sebagai sesi Member, bukan Admin", async () => {
  await withSecret(SECRET, async () => {
    const session = await import(sessionHref);
    const token = signToken("Member", "member-1");
    const verified = session.verifySessionToken(token, NOW + 1000);
    assert.equal(verified?.role, "Member");
    assert.equal(session.isAdminRole(verified?.role ?? ""), false);
    assert.equal(session.isMemberRole(verified?.role ?? ""), true);
    assert.equal(session.verifyAdminSessionToken(token, NOW + 1000), null);
    assert.equal(session.getSessionCookieName("admin"), "fcc_admin_session");
    assert.equal(session.getSessionCookieName("member"), "fcc_member_session");
  });
});
