import { randomInt } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";

/** Q10: QR absensi dan QR visit berlaku 15 menit. */
export const QR_TTL_MS = 15 * 60 * 1000;

const TOKEN_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** Format kode QR: FCC-ddmmyy-xxxx. */
export function generateQrToken(now = new Date()): string {
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yy = String(now.getFullYear() % 100).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += TOKEN_ALPHABET[randomInt(TOKEN_ALPHABET.length)];
  }
  return `FCC-${dd}${mm}${yy}-${suffix}`;
}

/** Tandai QR Pending yang lewat masa berlaku sebagai Expired dan lepas kuotanya. */
export async function expireStaleQrTokens(
  db: Prisma.TransactionClient,
  now = new Date(),
): Promise<void> {
  const stale = await db.qrToken.findMany({
    where: { status: "PENDING", expiresAt: { lte: now } },
    select: { id: true, type: true, referenceId: true },
  });
  if (stale.length === 0) return;

  const ids = stale.map((item) => item.id);
  const attendanceIds = stale
    .filter((item) => item.type === "ATTENDANCE")
    .map((item) => item.referenceId);
  const visitIds = stale
    .filter((item) => item.type === "VISIT")
    .map((item) => item.referenceId);

  await db.qrToken.updateMany({
    where: { id: { in: ids }, status: "PENDING" },
    data: { status: "EXPIRED" },
  });
  if (attendanceIds.length > 0) {
    await db.attendance.updateMany({
      where: { id: { in: attendanceIds }, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
  }
  if (visitIds.length > 0) {
    await db.visit.updateMany({
      where: { id: { in: visitIds }, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
  }
}
