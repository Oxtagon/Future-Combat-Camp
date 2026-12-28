import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { ApiError } from "./errors";
import { assertActiveMembership } from "./membership";
import { expireStaleQrTokens, generateQrToken, QR_TTL_MS } from "./qr";
import { requiredDecision, requiredString } from "./validation";

const ATTENDANCE_STATUSES = ["PENDING", "APPROVED", "REJECTED", "EXPIRED"] as const;
type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export { ATTENDANCE_STATUSES };

export async function createAttendanceQr(
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const sessionId = requiredString(body.sessionId, "Sesi", { max: 100 });

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Session" WHERE "id" = ${sessionId} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Sesi tidak ditemukan.");

    const session = await tx.session.findUnique({
      where: { id: sessionId },
      include: { class: { select: { id: true, jenis: true, status: true } } },
    });
    if (!session) throw new ApiError(404, "Sesi tidak ditemukan.");
    if (session.status !== "SCHEDULED") {
      throw new ApiError(409, "Sesi tidak tersedia untuk absensi.");
    }
    if (session.class.status !== "ACTIVE") {
      throw new ApiError(409, "Kelas tidak aktif.");
    }

    await expireStaleQrTokens(tx, now);
    const { membership } = await assertActiveMembership(tx, memberId, now);

    const existing = await tx.attendance.findUnique({
      where: { memberId_sessionId: { memberId, sessionId } },
      include: { qrToken: true },
    });
    if (existing?.status === "APPROVED") {
      throw new ApiError(409, "Sudah ada absensi berhasil di sesi ini.");
    }
    if (existing?.status === "PENDING") {
      if (
        existing.qrToken &&
        existing.qrToken.status === "PENDING" &&
        existing.qrToken.expiresAt > now
      ) {
        throw new ApiError(409, "Masih ada QR absensi aktif untuk sesi ini.");
      }
      throw new ApiError(409, "Absensi sesi ini sedang menunggu verifikasi.");
    }

    const activeCount = await tx.attendance.count({
      where: { sessionId, status: { in: ["PENDING", "APPROVED"] } },
    });
    if (activeCount >= session.capacity) {
      throw new ApiError(409, "Kuota sesi sudah penuh.");
    }

    let attendanceId: string;
    if (existing) {
      await tx.attendance.update({
        where: { id: existing.id },
        data: { status: "PENDING", waktu: now, adminId: null, qrTokenId: null },
      });
      attendanceId = existing.id;
    } else {
      const created = await tx.attendance.create({
        data: { memberId, sessionId, status: "PENDING", waktu: now },
        select: { id: true },
      });
      attendanceId = created.id;
    }

    const token = generateQrToken("ATT");
    const expiresAt = new Date(now.getTime() + QR_TTL_MS);
    const qr = await tx.qrToken.create({
      data: {
        token,
        type: "ATTENDANCE",
        referenceId: attendanceId,
        status: "PENDING",
        createdAt: now,
        expiresAt,
      },
      select: { id: true, token: true, status: true, createdAt: true, expiresAt: true },
    });
    await tx.attendance.update({
      where: { id: attendanceId },
      data: { qrTokenId: qr.id },
    });

    const quotaUsed = activeCount + 1;
    return {
      attendanceId,
      status: "PENDING" as const,
      session: {
        id: session.id,
        classId: session.classId,
        class: { id: session.class.id, jenis: session.class.jenis },
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        capacity: session.capacity,
      },
      membership: {
        id: membership.id,
        startDate: membership.startDate,
        endDate: membership.endDate,
        status: membership.status,
      },
      qr: {
        token: qr.token,
        status: qr.status,
        createdAt: qr.createdAt,
        expiresAt: qr.expiresAt,
      },
      quotaUsed,
      quotaLeft: Math.max(0, session.capacity - quotaUsed),
    };
  });

  await tryRecordAuditLog({
    actorType: "MEMBER",
    actorId: memberId,
    activity: "ATTENDANCE_QR_CREATED",
    object: `attendance:${result.attendanceId}`,
    after: { sessionId, status: "PENDING" },
  });
  return result;
}

export async function listMemberAttendance(memberId: string, now = new Date()) {
  await prisma.$transaction((tx) => expireStaleQrTokens(tx, now));
  return prisma.attendance.findMany({
    where: { memberId },
    orderBy: { waktu: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      waktu: true,
      session: {
        select: {
          id: true,
          date: true,
          startTime: true,
          endTime: true,
          class: { select: { id: true, jenis: true } },
        },
      },
      qrToken: { select: { token: true, status: true, createdAt: true, expiresAt: true } },
      admin: { select: { name: true } },
    },
  });
}

export async function listAdminAttendance(
  filters: {
    sessionId?: string | null;
    classId?: string | null;
    status?: AttendanceStatus | null;
  } = {},
  now = new Date(),
) {
  await prisma.$transaction((tx) => expireStaleQrTokens(tx, now));
  return prisma.attendance.findMany({
    where: {
      ...(filters.sessionId ? { sessionId: filters.sessionId } : {}),
      ...(filters.classId ? { session: { classId: filters.classId } } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    orderBy: { waktu: "desc" },
    take: 200,
    select: {
      id: true,
      status: true,
      waktu: true,
      member: { select: { id: true, name: true, email: true, phone: true } },
      session: {
        select: {
          id: true,
          date: true,
          startTime: true,
          endTime: true,
          class: { select: { id: true, jenis: true } },
        },
      },
      qrToken: { select: { token: true, status: true, createdAt: true, expiresAt: true } },
      admin: { select: { id: true, name: true } },
    },
  });
}

export async function correctAttendance(
  adminId: string,
  attendanceId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const decision = requiredDecision(body.decision);
  const reason = requiredString(body.reason, "Alasan", { min: 3, max: 500 });

  const result = await prisma.$transaction(async (tx) => {
    const attendance = await tx.attendance.findUnique({
      where: { id: attendanceId },
      include: { qrToken: true },
    });
    if (!attendance) throw new ApiError(404, "Absensi tidak ditemukan.");

    if (attendance.status === decision) {
      return { attendance, idempotent: true };
    }

    if (decision === "APPROVED") {
      const session = await tx.session.findUnique({
        where: { id: attendance.sessionId },
        select: { id: true, status: true, class: { select: { status: true } }, capacity: true },
      });
      if (!session) throw new ApiError(404, "Sesi tidak ditemukan.");
      if (session.status === "CANCELLED") throw new ApiError(409, "Sesi sudah dibatalkan.");
      if (session.class.status !== "ACTIVE") throw new ApiError(409, "Kelas tidak aktif.");
      const activeCount = await tx.attendance.count({
        where: {
          sessionId: attendance.sessionId,
          status: { in: ["PENDING", "APPROVED"] },
          NOT: { id: attendance.id },
        },
      });
      if (activeCount >= session.capacity) throw new ApiError(409, "Kuota sesi sudah penuh.");
    }

    const updated = await tx.attendance.update({
      where: { id: attendanceId },
      data: {
        status: decision,
        adminId,
        waktu: now,
      },
      include: {
        member: { select: { id: true, name: true } },
        session: { select: { id: true, date: true, class: { select: { jenis: true } } } },
        admin: { select: { id: true, name: true } },
      },
    });

    if (attendance.status !== "APPROVED" && decision === "APPROVED") {
      await tx.$executeRaw`
        UPDATE "Member"
        SET "trainingSessions" = GREATEST("trainingSessions" - 1, 0)
        WHERE "id" = ${attendance.memberId}
      `;
    }

    if (attendance.qrTokenId) {
      await tx.qrToken.update({
        where: { id: attendance.qrTokenId },
        data: { status: decision === "APPROVED" ? "USED" : "REJECTED" },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity: decision === "APPROVED" ? "ATTENDANCE_CORRECTED_APPROVED" : "ATTENDANCE_CORRECTED_REJECTED",
        object: `attendance:${attendanceId}`,
        before: { status: attendance.status },
        after: { status: decision, reason, waktu: now.toISOString() },
      },
    });

    return { attendance: updated, idempotent: false };
  });

  return result;
}
