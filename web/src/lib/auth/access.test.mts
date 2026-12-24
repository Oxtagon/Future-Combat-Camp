import test from "node:test";
import assert from "node:assert/strict";

const accessHref = new URL("./access.ts", import.meta.url).href;

test("route Admin tanpa login ditolak, Admin biasa ditolak di route Super Admin", async () => {
  const {
    authorizePath,
    canAccessDashboard,
    canAccessSuperAdmin,
  } = await import(accessHref);

  assert.equal(authorizePath("/dashboard", null), "login");
  assert.equal(authorizePath("/dashboard/member", null), "login");

  const admin = { role: "Admin" };
  const superAdmin = { role: "Super Admin" };

  assert.equal(canAccessDashboard(admin), true);
  assert.equal(canAccessDashboard(superAdmin), true);
  assert.equal(authorizePath("/dashboard", admin), "allow");
  assert.equal(authorizePath("/dashboard/keuangan", admin), "allow");
  assert.equal(authorizePath("/dashboard", superAdmin), "allow");

  assert.equal(canAccessSuperAdmin(admin), false);
  assert.equal(canAccessSuperAdmin(superAdmin), true);
  assert.equal(canAccessSuperAdmin(null), false);
});

test("route Member tanpa login ditolak, Member ditolak di route Admin", async () => {
  const { authorizePath, canAccessMember } = await import(accessHref);
  const member = { role: "Member" };
  const admin = { role: "Admin" };

  assert.equal(authorizePath("/user", null), "login");
  assert.equal(authorizePath("/user/profil", null), "login");
  assert.equal(canAccessMember(member), true);
  assert.equal(canAccessMember(admin), false);

  assert.equal(authorizePath("/user", member), "allow");
  assert.equal(authorizePath("/user/jadwal", member), "allow");

  assert.equal(authorizePath("/dashboard", member), "login");
  assert.equal(authorizePath("/dashboard/member", member), "login");

  assert.equal(authorizePath("/user", admin), "forbidden");
  assert.equal(authorizePath("/user/profil", admin), "forbidden");
});

test("route publik tidak terganggu guard", async () => {
  const { authorizePath } = await import(accessHref);
  assert.equal(authorizePath("/", null), "allow");
  assert.equal(authorizePath("/login/member", null), "allow");
});
