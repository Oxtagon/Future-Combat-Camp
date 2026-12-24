-- Fase 8: Better Auth (QD96).
-- Satu tabel User untuk Super Admin, Admin, dan Member beserta sesi/akun Better Auth.
-- ID AdminUser dan MemberAccount dipertahankan agar relasi data lama tidak berubah.

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "username" TEXT,
    "displayUsername" TEXT,
    "memberId" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- Migrate AdminUser/Super Admin menjadi User.
INSERT INTO "User" (
    "id", "name", "email", "emailVerified", "image",
    "createdAt", "updatedAt", "role", "status", "username",
    "displayUsername", "memberId"
)
SELECT
    "id",
    "name",
    LOWER(COALESCE(NULLIF(TRIM("email"), ''), NULLIF(TRIM("username"), '') || '@admin.fcc.local', "id" || '@admin.fcc.local')),
    false,
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    "role"::text,
    "status"::text,
    NULLIF(LOWER(TRIM("username")), ''),
    NULLIF(TRIM("username"), ''),
    NULL
FROM "AdminUser";

-- Migrate MemberAccount menjadi User dengan role MEMBER.
INSERT INTO "User" (
    "id", "name", "email", "emailVerified", "image",
    "createdAt", "updatedAt", "role", "status", "username",
    "displayUsername", "memberId"
)
SELECT
    ma."id",
    m."name",
    LOWER(COALESCE(NULLIF(TRIM(ma."email"), ''), m."email")),
    false,
    NULL,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    'MEMBER',
    ma."status"::text,
    NULLIF(LOWER(TRIM(ma."username")), ''),
    NULLIF(TRIM(ma."username"), ''),
    ma."memberId"
FROM "MemberAccount" ma
INNER JOIN "Member" m ON m."id" = ma."memberId";

-- Salin kredensial password lama ke Account Better Auth (provider credential).
INSERT INTO "Account" (
    "id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt"
)
SELECT
    'admin_' || "id",
    "id",
    'credential',
    "id",
    "passwordHash",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "AdminUser";

INSERT INTO "Account" (
    "id", "accountId", "providerId", "userId", "password", "createdAt", "updatedAt"
)
SELECT
    'member_' || "id",
    "id",
    'credential',
    "id",
    "passwordHash",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "MemberAccount";

-- Arahkan relasi admin yang lama ke User tanpa mengubah nilai kolom.
ALTER TABLE "Renewal" DROP CONSTRAINT "Renewal_adminId_fkey";
ALTER TABLE "PrivateTraining" DROP CONSTRAINT "PrivateTraining_adminId_fkey";
ALTER TABLE "ScheduleChange" DROP CONSTRAINT "ScheduleChange_adminId_fkey";
ALTER TABLE "Attendance" DROP CONSTRAINT "Attendance_adminId_fkey";
ALTER TABLE "Expense" DROP CONSTRAINT "Expense_adminId_fkey";

ALTER TABLE "Renewal" ADD CONSTRAINT "Renewal_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PrivateTraining" ADD CONSTRAINT "PrivateTraining_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ScheduleChange" ADD CONSTRAINT "ScheduleChange_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- DropTable lama setelah data dan relasi dipindahkan.
DROP TABLE "MemberAccount";
DROP TABLE "AdminUser";

-- DropEnum lama yang sudah tidak dipakai.
DROP TYPE "AdminRole";
DROP TYPE "AdminStatus";

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_memberId_key" ON "User"("memberId");
CREATE UNIQUE INDEX "AuthSession_token_key" ON "AuthSession"("token");
CREATE INDEX "AuthSession_userId_idx" ON "AuthSession"("userId");
CREATE INDEX "Account_userId_idx" ON "Account"("userId");
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
