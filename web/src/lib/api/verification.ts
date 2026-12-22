import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "./errors";
import { assertActiveMembership } from "./membership";
import {
  optionalString,
  requiredDecision,
  requiredInt,
  requiredString,
} from "./validation";

type QrRow = Prisma.QrTokenGetPayload<Record<string, never>>;

async function expireToken(db: Prisma.TransactionClient, qr: QrRow): Promise<void> {
  await db.qrToken.update({ where: { id: qr.id }, data: { status: "EXPIRED" } });
  if (qr.type === "ATTENDANCE") {
    await db.attendance.updateMany({
      where: { id: qr.referenceId, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
  } else {
    await db.visit.updateMany({
      where: { id: qr.referenceId, status: "PENDING" },
      data: { status: "EXPIRED" },
    });
  }
}

async function loadQrState(db: Prisma.TransactionClient, rawToken: string) {
  const qr = await db.qrToken.findUnique({ where: { token: rawToken } });
  if (!qr) throw new ApiError(404, "QR tidak ditemukan.");

  if (qr.type === "ATTENDANCE") {
    const attendance = await db.attendance.findUnique({
      where: { id: qr.referenceId },
      select: {
        id: true,
        status: true,
        waktu: true,
        memberId: true,
        adminId: true,
        member: { select: { id: true, name: true, email: true, phone: true } },
        session: {
          select: {
            id: true,
            date: true,
            startTime: true,
            endTime: true,
            capacity: true,
            class: { select: { id: true, jenis: true } },
          },
        },
        admin: { select: { id: true, name: true } },
      },
    });
    return {
      token: {
        token: qr.token,
        type: qr.type,
        status: qr.status,
        createdAt: qr.createdAt,
        expiresAt: qr.expiresAt,
      },
      attendance,
      visit: null,
      transaction: null,
    };
  }

  const visit = await db.visit.findUnique({
    where: { id: qr.referenceId },
    include: { class: { select: { id: true, jenis: true } } },
  });
  const transaction = visit
    ? await db.transaction.findFirst({
        where: { type: "VISIT", referenceId: visit.id },
        orderBy: { confirmedAt: "desc" },
      })
    : null;
  return {
    token: {
      token: qr.token,
      type: qr.type,
      status: qr.status,
      createdAt: qr.createdAt,
      expiresAt: qr.expiresAt,
    },
    attendance: null,
    visit,
    transaction,
  };
}

export async function lookupQr(rawToken: string, now = new Date()) {
  const token = requiredString(rawToken, "Token QR", { max: 200 });
  return prisma.$transaction(async (tx) => {
    const qr = await tx.qrToken.findUnique({ where: { token } });
    if (!qr) throw new ApiError(404, "QR tidak ditemukan.");
    if (qr.status === "PENDING" && qr.expiresAt <= now) {
      await expireToken(tx, qr);
    }
    return loadQrState(tx, token);
  });
}

export async function decideQr(
  rawToken: string,
  body: Record<string, unknown>,
  adminId: string,
  now = new Date(),
) {
  const token = requiredString(rawToken, "Token QR", { max: 200 });
  const decision = requiredDecision(body.decision);
  const reason = optionalString(body.reason, "Alasan", { max: 500 });
  const amount =
    body.amount === undefined || body.amount === null || body.amount === ""
      ? null
      : requiredInt(body.amount, "Nominal", { min: 1 });
  const paymentMethod = optionalString(body.paymentMethod, "Metode pembayaran", { max: 80 });
  const category = optionalString(body.category, "Kategori transaksi", { max: 100 });

  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "QrToken" WHERE "token" = ${token} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "QR tidak ditemukan.");

    const qr = await tx.qrToken.findUnique({ where: { token } });
    if (!qr) throw new ApiError(404, "QR tidak ditemukan.");

    if (qr.status === "USED" || qr.status === "REJECTED") {
      const previousDecision = qr.status === "USED" ? "APPROVED" : "REJECTED";
      if (previousDecision !== decision) {
        throw new ApiError(409, "QR sudah diputuskan sebelumnya.");
      }
      return { kind: "done" as const, idempotent: true };
    }

    if (qr.status === "EXPIRED" || (qr.status === "PENDING" && qr.expiresAt <= now)) {
      if (qr.status === "PENDING") await expireToken(tx, qr);
      return { kind: "expired" as const, idempotent: false };
    }

    if (qr.type === "ATTENDANCE") {
      const attendance = await tx.attendance.findUnique({
        where: { id: qr.referenceId },
        include: {
          session: { include: { class: { select: { id: true, jenis: true, status: true } } } },
        },
      });
      if (!attendance) throw new ApiError(409, "Data absensi untuk QR ini tidak ditemukan.");

      if (decision === "REJECTED") {
        const rejectionReason = requiredString(reason, "Alasan penolakan", { min: 3, max: 500 });
        await tx.qrToken.update({ where: { id: qr.id }, data: { status: "REJECTED" } });
        await tx.attendance.update({
          where: { id: attendance.id },
          data: { status: "REJECTED", adminId, waktu: now },
        });
        await tx.auditLog.create({
          data: {
            actorType: "ADMIN",
            actorId: adminId,
            activity: "ATTENDANCE_REJECTED",
            object: `attendance:${attendance.id}`,
            before: { status: attendance.status },
            after: { status: "REJECTED", reason: rejectionReason },
          },
        });
        return { kind: "done" as const, idempotent: false };
      }

      if (attendance.status !== "PENDING") {
        throw new ApiError(409, "Absensi ini sudah diputuskan.");
      }
      if (attendance.session.status === "CANCELLED") {
        throw new ApiError(409, "Sesi sudah dibatalkan.");
      }
      if (attendance.session.class.status !== "ACTIVE") {
        throw new ApiError(409, "Kelas tidak aktif.");
      }
      // BR-02: cek ulang membership saat Admin menyetujui.
      await assertActiveMembership(tx, attendance.memberId, now);
      const activeCount = await tx.attendance.count({
        where: {
          sessionId: attendance.sessionId,
          status: { in: ["PENDING", "APPROVED"] },
        },
      });
      if (activeCount > attendance.session.capacity) {
        throw new ApiError(409, "Kuota sesi sudah penuh.");
      }

      await tx.qrToken.update({ where: { id: qr.id }, data: { status: "USED" } });
      await tx.attendance.update({
        where: { id: attendance.id },
        data: { status: "APPROVED", adminId, waktu: now },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: adminId,
          activity: "ATTENDANCE_APPROVED",
          object: `attendance:${attendance.id}`,
          before: { status: attendance.status },
          after: { status: "APPROVED" },
        },
      });
      return { kind: "done" as const, idempotent: false };
    }

    // VISIT: satu QR untuk satu kunjungan/kelas; selesai hanya setelah bayar dikonfirmasi.
    const visit = await tx.visit.findUnique({ where: { id: qr.referenceId } });
    if (!visit) throw new ApiError(409, "Data visit untuk QR ini tidak ditemukan.");

    if (decision === "REJECTED") {
      const rejectionReason = requiredString(reason, "Alasan penolakan", { min: 3, max: 500 });
      await tx.qrToken.update({ where: { id: qr.id }, data: { status: "REJECTED" } });
      await tx.visit.update({ where: { id: visit.id }, data: { status: "REJECTED" } });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: adminId,
          activity: "VISIT_REJECTED",
          object: `visit:${visit.id}`,
          before: { status: visit.status },
          after: { status: "REJECTED", reason: rejectionReason },
        },
      });
      return { kind: "done" as const, idempotent: false };
    }

    if (visit.status !== "PENDING") {
      throw new ApiError(409, "Visit ini sudah diputuskan.");
    }
    if (amount === null) throw new ApiError(422, "Nominal wajib diisi.");
    if (!paymentMethod) throw new ApiError(422, "Metode pembayaran wajib diisi.");

    const transaction = await tx.transaction.create({
      data: {
        type: "VISIT",
        referenceId: visit.id,
        category: category ?? "Visit",
        amount,
        paymentMethod,
        status: "PAID",
        confirmedAt: now,
      },
    });
    await tx.qrToken.update({ where: { id: qr.id }, data: { status: "USED" } });
    await tx.visit.update({ where: { id: visit.id }, data: { status: "APPROVED" } });
    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity: "VISIT_APPROVED",
        object: `visit:${visit.id}`,
        before: { status: visit.status },
        after: {
          status: "APPROVED",
          transactionId: transaction.id,
          amount: transaction.amount,
          paymentMethod: transaction.paymentMethod,
        },
      },
    });
    return { kind: "done" as const, idempotent: false };
  });

  if (outcome.kind === "expired") {
    throw new ApiError(410, "QR sudah kedaluwarsa.");
  }

  const state = await prisma.$transaction((tx) => loadQrState(tx, token));
  return { ...state, idempotent: outcome.idempotent };
}
