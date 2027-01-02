-- CreateEnum
CREATE TYPE "CoachAttendanceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CoachAttendanceMethod" AS ENUM ('GPS', 'MANUAL');

-- CreateEnum
CREATE TYPE "CoachPayoutType" AS ENUM ('PER_SESSION', 'MONTHLY');

-- AlterEnum
ALTER TYPE "AuditActorType" ADD VALUE 'COACH';

-- AlterTable
ALTER TABLE "Coach" ADD COLUMN     "classId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "coachId" TEXT;

-- CreateTable
CREATE TABLE "CoachSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "campLatitude" DOUBLE PRECISION,
    "campLongitude" DOUBLE PRECISION,
    "tariffPerParticipant" INTEGER NOT NULL DEFAULT 0,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachAttendance" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "status" "CoachAttendanceStatus" NOT NULL DEFAULT 'PENDING',
    "method" "CoachAttendanceMethod" NOT NULL DEFAULT 'GPS',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "accuracyMeters" DOUBLE PRECISION,
    "distanceMeters" DOUBLE PRECISION,
    "note" TEXT,
    "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "participantCount" INTEGER,
    "tariffPerParticipant" INTEGER,
    "feeAmount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CoachAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachPayout" (
    "id" TEXT NOT NULL,
    "coachId" TEXT NOT NULL,
    "type" "CoachPayoutType" NOT NULL DEFAULT 'PER_SESSION',
    "periodStart" DATE,
    "periodEnd" DATE,
    "amount" INTEGER NOT NULL,
    "note" TEXT,
    "adminId" TEXT NOT NULL,
    "expenseId" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoachPayout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoachPayoutItem" (
    "id" TEXT NOT NULL,
    "payoutId" TEXT NOT NULL,
    "coachAttendanceId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "CoachPayoutItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoachAttendance_sessionId_status_idx" ON "CoachAttendance"("sessionId", "status");

-- CreateIndex
CREATE INDEX "CoachAttendance_status_idx" ON "CoachAttendance"("status");

-- CreateIndex
CREATE INDEX "CoachAttendance_coachId_idx" ON "CoachAttendance"("coachId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachAttendance_coachId_sessionId_key" ON "CoachAttendance"("coachId", "sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "CoachPayout_expenseId_key" ON "CoachPayout"("expenseId");

-- CreateIndex
CREATE INDEX "CoachPayout_coachId_paidAt_idx" ON "CoachPayout"("coachId", "paidAt");

-- CreateIndex
CREATE UNIQUE INDEX "CoachPayoutItem_coachAttendanceId_key" ON "CoachPayoutItem"("coachAttendanceId");

-- CreateIndex
CREATE INDEX "CoachPayoutItem_payoutId_idx" ON "CoachPayoutItem"("payoutId");

-- CreateIndex
CREATE INDEX "Coach_classId_idx" ON "Coach"("classId");

-- CreateIndex
CREATE UNIQUE INDEX "User_coachId_key" ON "User"("coachId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "Coach"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coach" ADD CONSTRAINT "Coach_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachSetting" ADD CONSTRAINT "CoachSetting_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttendance" ADD CONSTRAINT "CoachAttendance_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "Coach"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttendance" ADD CONSTRAINT "CoachAttendance_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachAttendance" ADD CONSTRAINT "CoachAttendance_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachPayout" ADD CONSTRAINT "CoachPayout_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "Coach"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachPayout" ADD CONSTRAINT "CoachPayout_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachPayout" ADD CONSTRAINT "CoachPayout_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachPayoutItem" ADD CONSTRAINT "CoachPayoutItem_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "CoachPayout"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoachPayoutItem" ADD CONSTRAINT "CoachPayoutItem_coachAttendanceId_fkey" FOREIGN KEY ("coachAttendanceId") REFERENCES "CoachAttendance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Satu absensi Pending/Approved per sesi (satu coach per sesi)
CREATE UNIQUE INDEX "CoachAttendance_sessionId_active_key" ON "CoachAttendance"("sessionId") WHERE "status" IN ('PENDING', 'APPROVED');
