-- CreateEnum
CREATE TYPE "CalloutResponse" AS ENUM ('ACCEPTED', 'DECLINED');

-- RenameColumn
ALTER TABLE "Callout" RENAME COLUMN "opponentConfirmedAt" TO "opponentRespondedAt";

-- AddColumn
ALTER TABLE "Callout" ADD COLUMN "opponentResponse" "CalloutResponse";
ALTER TABLE "Callout" ADD COLUMN "opponentReason" TEXT;
