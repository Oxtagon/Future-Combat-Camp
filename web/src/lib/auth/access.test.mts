import test from "node:test";
import assert from "node:assert/strict";

const accessHref = new URL("./access.ts", import.meta.url).href;
const sessionHref = new URL("./session.ts", import.meta.url).href;
const SECRET = "test-session-secret-yang-panjangnya-lebih-dari-32-karakter";

async function withSecret<T>(run: () => Promise<T>): Promise<T> {
  const previous = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = SECRET;
  try {
    return await run();
  } finally {
    if (previous === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previous;
  }
}

test("route Admin tanpa login ditolak, Admin biasa ditolak di route Super Admin", async () => {
  const { authorizePath, canAccessSuperAdmin } = await import(accessHref);
  const { createSessionToken, verifySessionToken } = await import(sessionHref);

  await withSecret(async () => {
    assert.equal(authorizePath("/dashboard", null), "login");
    assert.equal(authorizePath("/dashboard/member", null), "login");

    const adminSession = verifySessionToken(
      createSessionToken("Admin", "admin-1"),
    );
    const superAdminSession = verifySessionToken(
      createSessionToken("Super Admin", "sa-1"),
    );
    assert.ok(adminSession);
    assert.ok(superAdminSession);

    assert.equal(authorizePath("/dashboard", adminSession), "allow");
    assert.equal(authorizePath("/dashboard/keuangan", adminSession), "allow");
    assert.equal(authorizePath("/dashboard", superAdminSession), "allow");

    // Route khusus Super Admin (mis. /api/admin/audit-logs) memakai canAccessSuperAdmin.
    assert.equal(
      canAccessSuperAdmin({ role: "Admin" }),
      false,
      "Admin biasa harus ditolak di route Super Admin",
    );
    assert.equal(canAccessSuperAdmin({ role: "Super Admin" }), true);
    assert.equal(canAccessSuperAdmin(null), false);
  });
});

test("route Member tanpa login ditolak, Member ditolak di route Admin", async () => {
  const { authorizePath } = await import(accessHref);
  const { createSessionToken, verifySessionToken } = await import(sessionHref);

  await withSecret(async () => {
    assert.equal(authorizePath("/user", null), "login");
    assert.equal(authorizePath("/user/profil", null), "login");

    const memberSession = verifySessionToken(
      createSessionToken("Member", "member-1"),
    );
    const adminSession = verifySessionToken(
      createSessionToken("Admin", "admin-1"),
    );
    assert.ok(memberSession);
    assert.ok(adminSession);

    assert.equal(authorizePath("/user", memberSession), "allow");
    assert.equal(authorizePath("/user/jadwal", memberSession), "allow");

    // Member tidak boleh masuk route Admin.
    assert.equal(authorizePath("/dashboard", memberSession), "login");
    assert.equal(authorizePath("/dashboard/member", memberSession), "login");

    // Admin tidak boleh masuk route Member (BR-12).
    assert.equal(authorizePath("/user", adminSession), "forbidden");
    assert.equal(authorizePath("/user/profil", adminSession), "forbidden");
  });
});

test("route publik tidak terganggu guard", async () => {
  const { authorizePath } = await import(accessHref);
  assert.equal(authorizePath("/", null), "allow");
  assert.equal(authorizePath("/login/member", null), "allow");
});
