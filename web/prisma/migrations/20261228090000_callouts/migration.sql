-- CreateEnum
CREATE TYPE "CalloutType" AS ENUM ('TANTANGAN', 'SPARING');

-- CreateEnum
CREATE TYPE "CalloutTargetType" AS ENUM ('MEMBER', 'COACH');

-- CreateEnum
CREATE TYPE "CalloutStatus" AS ENUM ('PENDING_CONFIRMATION', 'PENDING_ADMIN', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "Coach" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Coach_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Callout" (
    "id" TEXT NOT NULL,
    "type" "CalloutType" NOT NULL,
    "targetType" "CalloutTargetType" NOT NULL,
    "status" "CalloutStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
    "challengerId" TEXT NOT NULL,
    "opponentId" TEXT,
    "coachId" TEXT,
    "opponentConfirmedAt" TIMESTAMP(3),
    "adminId" TEXT,
    "rejectionReason" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Callout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Coach_name_key" ON "Coach"("name");

-- CreateIndex
CREATE INDEX "Callout_challengerId_createdAt_idx" ON "Callout"("challengerId", "createdAt");

-- CreateIndex
CREATE INDEX "Callout_opponentId_status_idx" ON "Callout"("opponentId", "status");

-- CreateIndex
CREATE INDEX "Callout_status_idx" ON "Callout"("status");

-- CreateIndex
CREATE INDEX "Callout_coachId_idx" ON "Callout"("coachId");

-- AddForeignKey
ALTER TABLE "Callout" ADD CONSTRAINT "Callout_challengerId_fkey" FOREIGN KEY ("challengerId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Callout" ADD CONSTRAINT "Callout_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Callout" ADD CONSTRAINT "Callout_coachId_fkey" FOREIGN KEY ("coachId") REFERENCES "Coach"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Callout" ADD CONSTRAINT "Callout_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed default coaches
INSERT INTO "Coach" ("id", "name", "active", "createdAt")
VALUES
    ('coach-boxing', 'Coach Boxing', true, CURRENT_TIMESTAMP),
    ('coach-muay-thai', 'Coach Muay Thai', true, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;
