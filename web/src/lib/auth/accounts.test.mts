import test from "node:test";
import assert from "node:assert/strict";

const accountsHref = new URL("./accounts.ts", import.meta.url).href;
const passwordHref = new URL("./password.ts", import.meta.url).href;

type AuthAccount = {
  id: string;
  kind: "admin" | "member";
  name: string;
  email: string | null;
  username: string | null;
  passwordHash: string;
  role: "Admin" | "Super Admin" | "Member";
  active: boolean;
  memberId?: string;
};

async function setup() {
  const accounts = await import(accountsHref);
  const password = await import(passwordHref);
  const adminHash = password.hashPassword("admin123");
  const memberHash = password.hashPassword("member123");

  const admin: AuthAccount = {
    id: "admin-1",
    kind: "admin",
    name: "Admin FCC",
    email: "admin@futurecombatcamp.id",
    username: "admin",
    passwordHash: adminHash,
    role: "Super Admin",
    active: true,
  };
  const member: AuthAccount = {
    id: "account-1",
    kind: "member",
    name: "Karina Putri",
    email: "karina@example.com",
    username: "karina",
    passwordHash: memberHash,
    role: "Member",
    active: true,
    memberId: "member-1",
  };

  return { accounts, password, admin, member, adminHash, memberHash };
}

test("login Admin menerima email atau username dan mengembalikan role dari database", async () => {
  const { accounts, admin, member } = await setup();
  const calls = { admin: 0, member: 0 };
  const directory = {
    async findAdmin(identifier: string) {
      calls.admin += 1;
      return identifier === admin.email || identifier === admin.username
        ? admin
        : null;
    },
    async findMember() {
      calls.member += 1;
      return member;
    },
  };

  const byEmail = await accounts.loginWithDirectory(
    "  ADMIN@FUTURECOMBATCAMP.ID ",
    "admin123",
    directory,
  );
  assert.equal(byEmail.status, "ok");
  if (byEmail.status === "ok") {
    assert.equal(byEmail.account.id, "admin-1");
    assert.equal(byEmail.account.role, "Super Admin");
    assert.equal(byEmail.account.kind, "admin");
  }

  const byUsername = await accounts.loginWithDirectory(
    "admin",
    "admin123",
    directory,
  );
  assert.equal(byUsername.status, "ok");
  assert.equal(calls.member, 0);
});

test("password Admin salah tidak fallback ke akun Member", async () => {
  const { accounts, admin, member } = await setup();
  let memberLookups = 0;
  const directory = {
    async findAdmin() {
      return admin;
    },
    async findMember() {
      memberLookups += 1;
      return member;
    },
  };

  const result = await accounts.loginWithDirectory(
    admin.email ?? "admin",
    "kata-sandi-salah",
    directory,
  );
  assert.equal(result.status, "invalid");
  assert.equal(memberLookups, 0);
});

test("login Member memakai email/username + password dan akun nonaktif ditolak", async () => {
  const { accounts, member } = await setup();
  const directory = {
    async findAdmin() {
      return null;
    },
    async findMember(identifier: string) {
      return identifier === member.email || identifier === member.username
        ? member
        : null;
    },
  };

  const ok = await accounts.loginWithDirectory("karina", "member123", directory);
  assert.equal(ok.status, "ok");
  if (ok.status === "ok") {
    assert.equal(ok.account.role, "Member");
    assert.equal(ok.account.memberId, "member-1");
  }

  assert.equal(
    (await accounts.loginWithDirectory("karina", "salah", directory)).status,
    "invalid",
  );

  const inactiveDirectory = {
    findAdmin: directory.findAdmin,
    async findMember() {
      return { ...member, active: false };
    },
  };
  assert.equal(
    (await accounts.loginWithDirectory("karina", "member123", inactiveDirectory))
      .status,
    "inactive",
  );

  const pendingDirectory = {
    findAdmin: directory.findAdmin,
    async findMember() {
      return { ...member, active: false, pendingVerification: true };
    },
  };
  const pending = await accounts.loginWithDirectory(
    "karina",
    "member123",
    pendingDirectory,
  );
  assert.equal(pending.status, "pending");
  if (pending.status === "pending") {
    assert.equal(pending.account.memberId, "member-1");
  }
  assert.equal(
    (await accounts.loginWithDirectory("karina", "salah", pendingDirectory))
      .status,
    "invalid",
  );
});

test("hash password valid dan password/hash tidak masuk data publik atau audit log", async () => {
  const { accounts, admin, adminHash } = await setup();
  const { isValidPasswordHash } = await import(passwordHref);

  assert.equal(isValidPasswordHash(adminHash), true);
  assert.equal(isValidPasswordHash("admin123"), false);

  const publicAccount = accounts.toPublicAuthAccount(admin);
  assert.equal("passwordHash" in publicAccount, false);
  assert.equal("active" in publicAccount, false);
  assert.equal(publicAccount.initials, "AF");
  assert.equal(publicAccount.statusLabel, "Aktif");
  assert.equal(JSON.stringify(publicAccount).includes(adminHash), false);
  assert.equal(JSON.stringify(publicAccount).includes("admin123"), false);

  const auditSnapshot = accounts.toAuditAccountSnapshot(admin);
  const serialized = JSON.stringify(auditSnapshot);
  assert.equal(serialized.includes(adminHash), false);
  assert.equal(serialized.includes("admin123"), false);
  assert.equal(serialized.includes("password"), false);
  assert.deepEqual(auditSnapshot, {
    id: "admin-1",
    kind: "admin",
    name: "Admin FCC",
    role: "Super Admin",
  });
});
