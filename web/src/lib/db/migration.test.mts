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

function loadAllMigrations(): string {
  const dirs = readdirSync(migrationsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  assert.ok(dirs.length > 0, "Folder migrasi Prisma belum ada");
  return dirs
    .map((name) => {
      const file = path.join(migrationsPath, name, "migration.sql");
      return existsSync(file) ? readFileSync(file, "utf8") : "";
    })
    .join("\n");
}

function loadFase8Migration(): string {
  const dirs = readdirSync(migrationsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => name.includes("fase8_better_auth"))
    .sort();
  assert.equal(dirs.length, 1, "Migrasi Fase 8 belum ada");
  return readFileSync(path.join(migrationsPath, dirs[0], "migration.sql"), "utf8");
}

test("migrasi dari nol mencakup semua entitas PRD bagian 7", () => {
  const schema = readFileSync(schemaPath, "utf8");
  const migration = loadAllMigrations();
  const entities = [
    "Member",
    "User",
    "Account",
    "AuthSession",
    "Verification",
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
    "AuditLog",
    "Coach",
    "CoachSetting",
    "CoachAttendance",
    "CoachPayout",
    "CoachPayoutItem",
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
      `Tabel ${entity} belum ada di migrasi`,
    );
  }
});

test("migrasi memiliki constraint unik absensi, token QR, sesi, dan akun", () => {
  const migration = loadAllMigrations();

  for (const indexName of [
    "Attendance_memberId_sessionId_key",
    "QrToken_token_key",
    "User_email_key",
    "User_username_key",
    "User_memberId_key",
    "User_coachId_key",
    "AuthSession_token_key",
    "CoachAttendance_coachId_sessionId_key",
    "CoachAttendance_sessionId_active_key",
    "CoachPayout_expenseId_key",
    "CoachPayoutItem_coachAttendanceId_key",
  ]) {
    assert.match(
      migration,
      new RegExp(`CREATE UNIQUE INDEX "${indexName}"`),
      `Constraint unik ${indexName} belum ada`,
    );
  }
});

test("migrasi Fase 8 memindahkan AdminUser/MemberAccount ke User dan Account", () => {
  const migration = loadFase8Migration();
  assert.match(migration, /INSERT INTO "User"/);
  assert.match(migration, /INSERT INTO "Account"/);
  assert.match(migration, /'credential'/);
  assert.match(migration, /DROP TABLE "MemberAccount"/);
  assert.match(migration, /DROP TABLE "AdminUser"/);
  assert.match(migration, /"adminId"\) REFERENCES "User"\("id"\)/);
});

test("migrasi Fase 7 menambah field form Visit (kelas, tanggal lahir, jenis kelamin)", () => {
  const migration = loadAllMigrations();
  for (const column of [
    '"birthDate" DATE NOT NULL',
    '"gender" TEXT NOT NULL',
    '"classId" TEXT NOT NULL',
  ]) {
    assert.match(
      migration,
      new RegExp(`ADD COLUMN ${column.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
    );
  }
});

test("seed hanya membuat kelas Boxing/Muay Thai tanpa kredensial Admin dari env", () => {
  const seed = readFileSync(seedPath, "utf8");
  assert.match(seed, /"Boxing"/);
  assert.match(seed, /"Muay Thai"/);
  assert.doesNotMatch(
    seed,
    /process\.env\.ADMIN|ADMIN_(NAME|EMAIL|USERNAME|PASSWORD_HASH|ROLE)|SESSION_SECRET/,
  );
  assert.doesNotMatch(seed, /prisma\.user|prisma\.account|tx\.user|tx\.account/);
});
