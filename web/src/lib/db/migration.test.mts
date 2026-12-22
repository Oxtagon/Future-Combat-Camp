import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const webRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
const schemaPath = path.join(webRoot, "prisma/schema.prisma");
const migrationsPath = path.join(webRoot, "prisma/migrations");
const seedPath = path.join(webRoot, "prisma/seed.ts");

function loadInitialMigration(): string {
  const dirs = readdirSync(migrationsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  assert.ok(dirs.length > 0, "Folder migrasi Prisma belum ada");
  const firstMigration = path.join(migrationsPath, dirs[0], "migration.sql");
  assert.equal(existsSync(firstMigration), true, "migration.sql belum ada");
  return readFileSync(firstMigration, "utf8");
}

test("migrasi awal dari nol mencakup semua entitas PRD bagian 7", () => {
  const schema = readFileSync(schemaPath, "utf8");
  const migration = loadInitialMigration();
  const entities = [
    "Member",
    "MemberAccount",
    "Membership",
    "Renewal",
    "PrivateTraining",
    "ScheduleChange",
    "Notification",
    "Visit",
    "Class",
    "Session",
    "Attendance",
    "QrToken",
    "Transaction",
    "Expense",
    "AdminUser",
    "AuditLog",
  ];

  for (const entity of entities) {
    assert.match(
      schema,
      new RegExp(`model ${entity} \\{`),
      `Model ${entity} belum ada di schema`,
    );
    assert.match(
      migration,
      new RegExp(`CREATE TABLE "${entity}" \\(`),
      `Tabel ${entity} belum ada di migrasi awal`,
    );
  }
});

test("migrasi awal memiliki constraint unik absensi, token QR, dan akun member", () => {
  const migration = loadInitialMigration();

  for (const indexName of [
    "Attendance_memberId_sessionId_key",
    "QrToken_token_key",
    "MemberAccount_email_key",
    "MemberAccount_username_key",
  ]) {
    assert.match(
      migration,
      new RegExp(`CREATE UNIQUE INDEX "${indexName}"`),
      `Constraint unik ${indexName} belum ada`,
    );
  }
});

test("migrasi Fase 7 menambah field form Visit (kelas, tanggal lahir, jenis kelamin)", () => {
  const dirs = readdirSync(migrationsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const allSql = dirs
    .map((name) => {
      const file = path.join(migrationsPath, name, "migration.sql");
      return existsSync(file) ? readFileSync(file, "utf8") : "";
    })
    .join("\n");

  for (const column of ['"birthDate" DATE NOT NULL', '"gender" TEXT NOT NULL', '"classId" TEXT NOT NULL']) {
    assert.match(allSql, new RegExp(`ADD COLUMN ${column.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  }
});

test("seed berisi kelas Boxing/Muay Thai dan Super Admin dengan hash password", () => {
  const seed = readFileSync(seedPath, "utf8");
  assert.match(seed, /"Boxing"/);
  assert.match(seed, /"Muay Thai"/);
  assert.match(seed, /SUPER_ADMIN/);
  assert.match(seed, /ADMIN_PASSWORD_HASH/);
  assert.match(seed, /isValidPasswordHash/);
  assert.match(seed, /passwordHash/);
  assert.doesNotMatch(seed, /ADMIN_PASSWORD["']/);
});
