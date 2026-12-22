-- Fase 7: simpan field form Visit (Q6/QD42).
ALTER TABLE "Visit" ADD COLUMN "birthDate" DATE NOT NULL,
ADD COLUMN "gender" TEXT NOT NULL,
ADD COLUMN "classId" TEXT NOT NULL;

CREATE INDEX "Visit_classId_idx" ON "Visit"("classId");

ALTER TABLE "Visit" ADD CONSTRAINT "Visit_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
