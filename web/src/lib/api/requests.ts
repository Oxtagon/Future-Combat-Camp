import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import {
  MONTHLY_LEAVE_REQUEST_LIMIT,
  membershipTrainingSessions,
  renewalAmount,
} from "@/lib/member";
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
  member: { select: { id: true, name: true, email: true, classId: true, category: true } },
  class: { select: { id: true, jenis: true } },
  admin: { select: { id: true, name: true } },
  transaction: true,
} satisfies Prisma.RenewalInclude;

const privateTrainingInclude = {
  member: { select: { id: true, name: true, email: true } },
  class: { select: { id: true, jenis: true } },
  admin: { select: { id: true, name: true } },
} satisfies Prisma.PrivateTrainingInclude;

const leaveRequestInclude = {
  member: { select: { id: true, name: true, email: true, classId: true } },
  session: {
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      classId: true,
      class: { select: { id: true, jenis: true } },
    },
  },
  admin: { select: { id: true, name: true } },
} satisfies Prisma.LeaveRequestInclude;

async function assertApprovedMember(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { id: true, status: true, classId: true },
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

    await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Member" WHERE "id" = ${renewal.memberId} FOR UPDATE
    `;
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
    const amount = renewalAmount(member.category, renewal.packageMonths);
    const addedSessions = membershipTrainingSessions(renewal.packageMonths);

    await tx.member.update({
      where: { id: renewal.memberId },
      data: { trainingSessions: { increment: addedSessions } },
    });
    const transaction = await tx.transaction.create({
      data: {
        type: "MEMBERSHIP",
        referenceId: renewal.id,
        category: category ?? "Perpanjangan Membership",
        amount,
        paymentMethod: "Tunai di camp",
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

export async function createLeaveRequest(
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const sessionId = requiredString(body.sessionId, "Sesi", { max: 100 });
  const reason = requiredString(body.reason, "Alasan izin", { min: 3, max: 500 });
  const member = await assertApprovedMember(memberId);
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      classId: true,
      date: true,
      status: true,
      scheduleChanges: { select: { id: true } },
    },
  });
  if (!session) throw new ApiError(404, "Sesi latihan tidak ditemukan.");
  if (session.classId !== member.classId) {
    throw new ApiError(422, "Izin hanya untuk sesi kelas kamu sendiri.");
  }
  if (session.status !== "SCHEDULED" || session.scheduleChanges.length > 0) {
    throw new ApiError(409, "Sesi latihan ini tidak dapat diajukan izin.");
  }
  if (session.date.getTime() < startOfUtcDay(now).getTime()) {
    throw new ApiError(422, "Izin hanya dapat diajukan untuk sesi hari ini atau setelahnya.");
  }

  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  );

  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE`;
    const existing = await tx.leaveRequest.findUnique({
      where: { memberId_sessionId: { memberId, sessionId } },
      include: leaveRequestInclude,
    });
    if (existing) {
      if (existing.status === "PENDING") {
        return { leaveRequest: existing, idempotent: true };
      }
      throw new ApiError(409, "Izin untuk sesi ini sudah pernah diajukan.");
    }

    const used = await tx.leaveRequest.count({
      where: {
        memberId,
        submittedAt: { gte: monthStart, lt: nextMonthStart },
      },
    });
    if (used >= MONTHLY_LEAVE_REQUEST_LIMIT) {
      throw new ApiError(
        409,
        `Batas izin latihan maksimal ${MONTHLY_LEAVE_REQUEST_LIMIT} kali per bulan sudah tercapai.`,
      );
    }

    const created = await tx.leaveRequest.create({
      data: { memberId, sessionId, reason, status: "PENDING" },
      include: leaveRequestInclude,
    });
    return { leaveRequest: created, idempotent: false };
  });

  if (!outcome.idempotent) {
    await tryRecordAuditLog({
      actorType: "MEMBER",
      actorId: memberId,
      activity: "LEAVE_REQUEST_SUBMITTED",
      object: `leave-request:${outcome.leaveRequest.id}`,
      after: { status: outcome.leaveRequest.status, sessionId, reason },
    });
  }
  return outcome;
}

export async function listMemberLeaveRequests(memberId: string) {
  return prisma.leaveRequest.findMany({
    where: { memberId },
    orderBy: { submittedAt: "desc" },
    take: 100,
    include: leaveRequestInclude,
  });
}

export async function listAdminLeaveRequests() {
  return prisma.leaveRequest.findMany({
    orderBy: { submittedAt: "desc" },
    take: 200,
    include: leaveRequestInclude,
  });
}

export async function decideLeaveRequest(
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
      SELECT "id" FROM "LeaveRequest" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new ApiError(404, "Pengajuan izin latihan tidak ditemukan.");
    }
    const request = await tx.leaveRequest.findUnique({
      where: { id },
      include: { session: true },
    });
    if (!request) {
      throw new ApiError(404, "Pengajuan izin latihan tidak ditemukan.");
    }

    if (request.status === decision) return { idempotent: true };
    if (request.status !== "PENDING") {
      throw new ApiError(409, "Pengajuan izin latihan ini sudah diputuskan.");
    }

    await tx.leaveRequest.update({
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
        type: "LEAVE_REQUEST",
        title:
          decision === "APPROVED"
            ? "Izin latihan disetujui"
            : "Izin latihan ditolak",
        body:
          decision === "APPROVED"
            ? `Izin latihan tanggal ${parseDateOnlyValue(request.session.date)} pukul ${request.session.startTime}–${request.session.endTime} disetujui.`
            : `Pengajuan izin latihan ditolak. Alasan: ${reason}`,
        referenceId: request.id,
        createdAt: now,
      },
    });
    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity:
          decision === "APPROVED"
            ? "LEAVE_REQUEST_APPROVED"
            : "LEAVE_REQUEST_REJECTED",
        object: `leave-request:${id}`,
        before: { status: request.status },
        after: { status: decision, ...(reason ? { reason } : {}) },
      },
    });
    return { idempotent: false };
  });

  const leaveRequest = await prisma.leaveRequest.findUnique({
    where: { id },
    include: leaveRequestInclude,
  });
  if (!leaveRequest) {
    throw new ApiError(404, "Pengajuan izin latihan tidak ditemukan.");
  }
  return { leaveRequest, idempotent: outcome.idempotent };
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
