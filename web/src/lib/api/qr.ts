import { randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";

/** Q10: QR absensi dan QR visit berlaku 15 menit. */
export const QR_TTL_MS = 15 * 60 * 1000;

export function generateQrToken(prefix: "ATT" | "VIS"): string {
  return `${prefix}-${randomBytes(18).toString("base64url")}`;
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
