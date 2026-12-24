import test from "node:test";
import assert from "node:assert/strict";

const accountsHref = new URL("./accounts.ts", import.meta.url).href;
const rolesHref = new URL("./roles.ts", import.meta.url).href;

function user(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-1",
    name: "Admin FCC",
    email: "admin@futurecombatcamp.id",
    username: "admin",
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    memberId: null,
    member: null,
    ...overrides,
  };
}

test("User admin dipetakan ke role Admin/Super Admin tanpa data rahasia", async () => {
  const accounts = await import(accountsHref);
  const admin = accounts.mapUserToAuthAccount(user());
  assert.ok(admin);
  assert.equal(admin.kind, "admin");
  assert.equal(admin.role, "Super Admin");
  assert.equal(admin.active, true);
  assert.equal(admin.memberId, undefined);

  const inactive = accounts.mapUserToAuthAccount(
    user({ role: "ADMIN", status: "INACTIVE" }),
  );
  assert.equal(inactive?.role, "Admin");
  assert.equal(inactive?.active, false);

  assert.equal(accounts.mapUserToAuthAccount(user({ role: "TIDAK_DIKENAL" })), null);

  const publicAccount = accounts.toPublicAuthAccount(admin);
  assert.equal("active" in publicAccount, false);
  assert.equal("password" in publicAccount, false);
  assert.equal(publicAccount.initials, "AF");
  assert.equal(publicAccount.statusLabel, "Aktif");
  assert.equal(JSON.stringify(publicAccount).includes("password"), false);

  assert.deepEqual(accounts.toAuditAccountSnapshot(admin), {
    id: "user-1",
    kind: "admin",
    name: "Admin FCC",
    role: "Super Admin",
  });
});

test("User Member mengikuti status User dan Member untuk aktif atau pending", async () => {
  const accounts = await import(accountsHref);
  const base = user({
    id: "user-member",
    name: "Nama Akun",
    email: "member@example.test",
    role: "MEMBER",
    status: "APPROVED",
    memberId: "member-1",
    member: { name: "Karina Putri", status: "APPROVED" },
  });

  const active = accounts.mapUserToAuthAccount(base);
  assert.ok(active);
  assert.equal(active.kind, "member");
  assert.equal(active.role, "Member");
  assert.equal(active.name, "Karina Putri");
  assert.equal(active.memberId, "member-1");
  assert.equal(active.active, true);
  assert.equal(active.pendingVerification, undefined);

  const pending = accounts.mapUserToAuthAccount({
    ...base,
    status: "PENDING",
    member: { name: "Karina Putri", status: "PENDING" },
  });
  assert.equal(pending?.active, false);
  assert.equal(pending?.pendingVerification, true);

  const rejected = accounts.mapUserToAuthAccount({
    ...base,
    status: "REJECTED",
    member: { name: "Karina Putri", status: "REJECTED" },
  });
  assert.equal(rejected?.active, false);
  assert.equal(rejected?.pendingVerification, undefined);

  const mismatch = accounts.mapUserToAuthAccount({
    ...base,
    status: "APPROVED",
    member: { name: "Karina Putri", status: "PENDING" },
  });
  assert.equal(mismatch?.active, false);
});

test("label role database dipetakan ke role aplikasi", async () => {
  const roles = await import(rolesHref);
  assert.equal(roles.toAuthRoleLabel("SUPER_ADMIN"), "Super Admin");
  assert.equal(roles.toAuthRoleLabel("ADMIN"), "Admin");
  assert.equal(roles.toAuthRoleLabel("MEMBER"), "Member");
  assert.equal(roles.toAuthRoleLabel("LAIN"), null);
  assert.equal(roles.isAdminRole("Admin"), true);
  assert.equal(roles.isAdminRole("Member"), false);
  assert.equal(roles.isSuperAdminRole("Super Admin"), true);
  assert.equal(roles.isSuperAdminRole("Admin"), false);
});
