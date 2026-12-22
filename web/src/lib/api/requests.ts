import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { ApiError } from "./errors";
import {
  addDays,
  membershipPeriod,
  optionalString,
  parseDateOnlyValue,
  requiredDateOnly,
  requiredDecision,
  requiredInt,
  requiredString,
  requiredTime,
  startOfUtcDay,
} from "./validation";

const renewalInclude = {
  member: { select: { id: true, name: true, email: true, classId: true } },
  class: { select: { id: true, jenis: true } },
  admin: { select: { id: true, name: true } },
  transaction: true,
} satisfies Prisma.RenewalInclude;

const privateTrainingInclude = {
  member: { select: { id: true, name: true, email: true } },
  class: { select: { id: true, jenis: true } },
  admin: { select: { id: true, name: true } },
} satisfies Prisma.PrivateTrainingInclude;

async function assertApprovedMember(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { id: true, status: true },
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");
  if (member.status !== "APPROVED") {
    throw new ApiError(409, "Akun member belum aktif.");
  }
  return member;
}

export async function createRenewal(memberId: string, body: Record<string, unknown>) {
  const packageMonths = requiredInt(body.packageMonths, "Paket", { min: 1, max: 12 });
  const classId = requiredString(body.classId, "Kelas", { max: 100 });
  await assertApprovedMember(memberId);
  const classRow = await prisma.class.findUnique({ where: { id: classId } });
  if (!classRow || classRow.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }

  const existing = await prisma.renewal.findFirst({
    where: { memberId, classId, packageMonths, status: "PENDING" },
    include: renewalInclude,
  });
  if (existing) return { renewal: existing, idempotent: true };

  const renewal = await prisma.renewal.create({
    data: { memberId, classId, packageMonths, status: "PENDING" },
    include: renewalInclude,
  });
  await tryRecordAuditLog({
    actorType: "MEMBER",
    actorId: memberId,
    activity: "RENEWAL_SUBMITTED",
    object: `renewal:${renewal.id}`,
    after: { status: renewal.status, packageMonths, classId },
  });
  return { renewal, idempotent: false };
}

export async function listMemberRenewals(memberId: string) {
  return prisma.renewal.findMany({
    where: { memberId },
    orderBy: { submittedAt: "desc" },
    take: 100,
    include: renewalInclude,
  });
}

export async function listAdminRenewals() {
  return prisma.renewal.findMany({
    orderBy: { submittedAt: "desc" },
    take: 200,
    include: renewalInclude,
  });
}

export async function decideRenewal(
  adminId: string,
  id: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const decision = requiredDecision(body.decision);
  const reason =
    decision === "REJECTED"
      ? requiredString(body.reason, "Alasan penolakan", { min: 3, max: 500 })
      : null;
  const amount =
    decision === "APPROVED" ? requiredInt(body.amount, "Nominal", { min: 1 }) : null;
  const paymentMethod =
    decision === "APPROVED"
      ? requiredString(body.paymentMethod, "Metode pembayaran", { max: 80 })
      : null;
  const category =
    decision === "APPROVED"
      ? (optionalString(body.category, "Kategori transaksi", { max: 100 }) ?? "Perpanjangan Membership")
      : null;

  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Renewal" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Pengajuan perpanjangan tidak ditemukan.");
    const renewal = await tx.renewal.findUnique({ where: { id } });
    if (!renewal) throw new ApiError(404, "Pengajuan perpanjangan tidak ditemukan.");

    if (renewal.status === decision) {
      return { idempotent: true };
    }
    if (renewal.status !== "PENDING") {
      throw new ApiError(409, "Pengajuan perpanjangan ini sudah diputuskan.");
    }

    if (decision === "REJECTED") {
      await tx.renewal.update({
        where: { id },
        data: {
          status: "REJECTED",
          adminId,
          rejectionReason: reason,
          decidedAt: now,
        },
      });
      await tx.notification.create({
        data: {
          memberId: renewal.memberId,
          type: "RENEWAL",
          title: "Perpanjangan ditolak",
          body: `Pengajuan perpanjangan ditolak. Alasan: ${reason}`,
          referenceId: renewal.id,
          createdAt: now,
        },
      });
      await tx.auditLog.create({
        data: {
          actorType: "ADMIN",
          actorId: adminId,
          activity: "RENEWAL_REJECTED",
          object: `renewal:${id}`,
          before: { status: renewal.status },
          after: { status: "REJECTED", reason: reason ?? "" },
        },
      });
      return { idempotent: false };
    }

    const member = await tx.member.findUnique({ where: { id: renewal.memberId } });
    if (!member || member.status !== "APPROVED") {
      throw new ApiError(409, "Member belum aktif.");
    }
    const today = startOfUtcDay(now);
    const latest = await tx.membership.findFirst({
      where: { memberId: renewal.memberId },
      orderBy: { endDate: "desc" },
    });
    const start =
      latest && startOfUtcDay(latest.endDate) >= today
        ? addDays(startOfUtcDay(latest.endDate), 1)
        : today;
    const period = membershipPeriod(start, renewal.packageMonths);

    const transaction = await tx.transaction.create({
      data: {
        type: "MEMBERSHIP",
        referenceId: renewal.id,
        category: category ?? "Perpanjangan Membership",
        amount: amount ?? 0,
        paymentMethod: paymentMethod ?? "",
        status: "PAID",
        confirmedAt: now,
      },
    });
    await tx.membership.create({
      data: {
        memberId: renewal.memberId,
        startDate: period.startDate,
        endDate: period.endDate,
        status: "ACTIVE",
      },
    });
    await tx.renewal.update({
      where: { id },
      data: {
        status: "APPROVED",
        adminId,
        rejectionReason: null,
        transactionId: transaction.id,
        decidedAt: now,
      },
    });
    await tx.notification.create({
      data: {
        memberId: renewal.memberId,
        type: "RENEWAL",
        title: "Perpanjangan disetujui",
        body: `Membership aktif sampai ${parseDateOnlyValue(period.endDate)}.`,
        referenceId: renewal.id,
        createdAt: now,
      },
    });
    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity: "RENEWAL_APPROVED",
        object: `renewal:${id}`,
        before: { status: renewal.status },
        after: {
          status: "APPROVED",
          transactionId: transaction.id,
          amount: transaction.amount,
          startDate: parseDateOnlyValue(period.startDate),
          endDate: parseDateOnlyValue(period.endDate),
        },
      },
    });
    return { idempotent: false };
  });

  const renewal = await prisma.renewal.findUnique({
    where: { id },
    include: renewalInclude,
  });
  if (!renewal) throw new ApiError(404, "Pengajuan perpanjangan tidak ditemukan.");
  return { renewal, idempotent: outcome.idempotent };
}

export async function createPrivateTraining(
  memberId: string,
  body: Record<string, unknown>,
) {
  const date = requiredDateOnly(body.date, "Tanggal");
  const time = requiredTime(body.time, "Waktu");
  const classId = requiredString(body.classId, "Jenis kelas", { max: 100 });
  const notes = optionalString(body.notes, "Keterangan", { max: 500 });
  await assertApprovedMember(memberId);
  const classRow = await prisma.class.findUnique({ where: { id: classId } });
  if (!classRow || classRow.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }

  const existing = await prisma.privateTraining.findFirst({
    where: { memberId, date, time, classId, notes, status: "PENDING" },
    include: privateTrainingInclude,
  });
  if (existing) return { privateTraining: existing, idempotent: true };

  const created = await prisma.privateTraining.create({
    data: { memberId, date, time, classId, notes, status: "PENDING" },
    include: privateTrainingInclude,
  });
  await tryRecordAuditLog({
    actorType: "MEMBER",
    actorId: memberId,
    activity: "PRIVATE_TRAINING_SUBMITTED",
    object: `private-training:${created.id}`,
    after: { status: created.status, date: parseDateOnlyValue(date), time, classId },
  });
  return { privateTraining: created, idempotent: false };
}

export async function listMemberPrivateTrainings(memberId: string) {
  return prisma.privateTraining.findMany({
    where: { memberId },
    orderBy: { submittedAt: "desc" },
    take: 100,
    include: privateTrainingInclude,
  });
}

export async function listAdminPrivateTrainings() {
  return prisma.privateTraining.findMany({
    orderBy: { submittedAt: "desc" },
    take: 200,
    include: privateTrainingInclude,
  });
}

export async function decidePrivateTraining(
  adminId: string,
  id: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const decision = requiredDecision(body.decision);
  const reason =
    decision === "REJECTED"
      ? requiredString(body.reason, "Alasan penolakan", { min: 3, max: 500 })
      : null;

  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "PrivateTraining" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new ApiError(404, "Pengajuan Private Training tidak ditemukan.");
    }
    const request = await tx.privateTraining.findUnique({ where: { id } });
    if (!request) throw new ApiError(404, "Pengajuan Private Training tidak ditemukan.");

    if (request.status === decision) return { idempotent: true };
    if (request.status !== "PENDING") {
      throw new ApiError(409, "Pengajuan Private Training ini sudah diputuskan.");
    }

    await tx.privateTraining.update({
      where: { id },
      data: {
        status: decision,
        adminId,
        rejectionReason: reason,
        decidedAt: now,
      },
    });
    await tx.notification.create({
      data: {
        memberId: request.memberId,
        type: "PRIVATE_TRAINING",
        title: decision === "APPROVED" ? "Private Training disetujui" : "Private Training ditolak",
        body:
          decision === "APPROVED"
            ? `Pengajuan Private Training tanggal ${parseDateOnlyValue(request.date)} pukul ${request.time} disetujui.`
            : `Pengajuan Private Training ditolak. Alasan: ${reason}`,
        referenceId: request.id,
        createdAt: now,
      },
    });
    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity:
          decision === "APPROVED" ? "PRIVATE_TRAINING_APPROVED" : "PRIVATE_TRAINING_REJECTED",
        object: `private-training:${id}`,
        before: { status: request.status },
        after: { status: decision, ...(reason ? { reason } : {}) },
      },
    });
    return { idempotent: false };
  });

  const privateTraining = await prisma.privateTraining.findUnique({
    where: { id },
    include: privateTrainingInclude,
  });
  if (!privateTraining) {
    throw new ApiError(404, "Pengajuan Private Training tidak ditemukan.");
  }
  return { privateTraining, idempotent: outcome.idempotent };
}

export async function listMemberNotifications(memberId: string) {
  return prisma.notification.findMany({
    where: { memberId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function markNotificationRead(memberId: string, id: string) {
  const result = await prisma.notification.updateMany({
    where: { id, memberId },
    data: { isRead: true },
  });
  if (result.count === 0) throw new ApiError(404, "Notifikasi tidak ditemukan.");
  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification) throw new ApiError(404, "Notifikasi tidak ditemukan.");
  return notification;
}
