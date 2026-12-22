import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { ApiError } from "./errors";
import { expireStaleQrTokens } from "./qr";
import {
  isRecord,
  optionalEnum,
  optionalInt,
  optionalString,
  parseDateOnlyValue,
  requiredDateOnly,
  requiredEnum,
  requiredInt,
  requiredString,
  requiredTime,
} from "./validation";

const CLASS_STATUSES = ["ACTIVE", "INACTIVE"] as const;
const SESSION_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED"] as const;
const SCHEDULE_CHANGE_TYPES = ["LIBUR", "PINDAH_JADWAL"] as const;

export const adminSessionInclude = {
  class: { select: { id: true, jenis: true } },
  attendances: {
    where: { status: { in: ["PENDING", "APPROVED"] as ("PENDING" | "APPROVED")[] } },
    select: { memberId: true, status: true },
  },
} satisfies Prisma.SessionInclude;

type SessionWithCount = Prisma.SessionGetPayload<{ include: typeof adminSessionInclude }>;

function withQuota(session: SessionWithCount) {
  const { attendances, ...rest } = session;
  return {
    ...rest,
    quotaUsed: attendances.length,
    quotaLeft: Math.max(0, session.capacity - attendances.length),
  };
}

export async function listAdminClasses() {
  return prisma.class.findMany({
    orderBy: { jenis: "asc" },
    include: {
      _count: { select: { members: true, sessions: true } },
    },
  });
}

export async function createClass(adminId: string, body: Record<string, unknown>) {
  const jenis = requiredString(body.jenis, "Jenis kelas", { min: 2, max: 60 });
  const status = optionalEnum(body.status, "Status kelas", CLASS_STATUSES) ?? "ACTIVE";
  try {
    const created = await prisma.class.create({
      data: { jenis, status },
      select: { id: true, jenis: true, status: true },
    });
    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: adminId,
      activity: "CLASS_CREATED",
      object: `class:${created.id}`,
      after: { jenis: created.jenis, status: created.status },
    });
    return created;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Jenis kelas sudah ada.");
    }
    throw error;
  }
}

export async function updateClass(adminId: string, id: string, body: Record<string, unknown>) {
  const data: Prisma.ClassUpdateInput = {};
  if (body.status !== undefined) {
    data.status = requiredEnum(body.status, "Status kelas", CLASS_STATUSES);
  }
  if (body.jenis !== undefined) {
    data.jenis = requiredString(body.jenis, "Jenis kelas", { min: 2, max: 60 });
  }
  if (Object.keys(data).length === 0) throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
  const before = await prisma.class.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "Kelas tidak ditemukan.");
  try {
    const updated = await prisma.class.update({
      where: { id },
      data,
      select: { id: true, jenis: true, status: true },
    });
    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: adminId,
      activity: "CLASS_UPDATED",
      object: `class:${id}`,
      before: { jenis: before.jenis, status: before.status },
      after: { jenis: updated.jenis, status: updated.status },
    });
    return updated;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Jenis kelas sudah ada.");
    }
    throw error;
  }
}

function normalizeSessionTimes(startTime: string, endTime: string) {
  if (startTime >= endTime) {
    throw new ApiError(422, "Jam selesai harus setelah jam mulai.");
  }
}

export async function createSession(
  adminId: string,
  body: Record<string, unknown>,
) {
  const classId = requiredString(body.classId, "Kelas", { max: 100 });
  const date = requiredDateOnly(body.date, "Tanggal sesi");
  const startTime = requiredTime(body.startTime, "Jam mulai");
  const endTime = requiredTime(body.endTime, "Jam selesai");
  normalizeSessionTimes(startTime, endTime);
  const capacity = optionalInt(body.capacity, "Kapasitas", { min: 1, max: 20 }) ?? 20;

  const classRow = await prisma.class.findUnique({ where: { id: classId } });
  if (!classRow || classRow.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }

  const session = await prisma.session.create({
    data: { classId, date, startTime, endTime, capacity, status: "SCHEDULED" },
    include: { class: { select: { id: true, jenis: true } } },
  });
  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "SESSION_CREATED",
    object: `session:${session.id}`,
    after: {
      classId,
      date: parseDateOnlyValue(date),
      startTime,
      endTime,
      capacity,
    },
  });
  return { ...session, quotaUsed: 0, quotaLeft: session.capacity };
}

export async function updateSession(adminId: string, id: string, body: Record<string, unknown>) {
  const before = await prisma.session.findUnique({ where: { id } });
  if (!before) throw new ApiError(404, "Sesi tidak ditemukan.");

  const data: Prisma.SessionUpdateInput = {};
  if (body.status !== undefined) {
    data.status = requiredEnum(body.status, "Status sesi", SESSION_STATUSES);
  }
  if (body.capacity !== undefined) {
    data.capacity = requiredInt(body.capacity, "Kapasitas", { min: 1, max: 20 });
  }
  if (body.date !== undefined) data.date = requiredDateOnly(body.date, "Tanggal sesi");
  const nextStart =
    body.startTime !== undefined
      ? requiredTime(body.startTime, "Jam mulai")
      : before.startTime;
  const nextEnd =
    body.endTime !== undefined ? requiredTime(body.endTime, "Jam selesai") : before.endTime;
  normalizeSessionTimes(nextStart, nextEnd);
  if (body.startTime !== undefined) data.startTime = nextStart;
  if (body.endTime !== undefined) data.endTime = nextEnd;
  if (Object.keys(data).length === 0) throw new ApiError(422, "Tidak ada perubahan yang dikirim.");

  const updated = await prisma.session.update({
    where: { id },
    data,
    include: { class: { select: { id: true, jenis: true } } },
  });
  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "SESSION_UPDATED",
    object: `session:${id}`,
    before: {
      status: before.status,
      capacity: before.capacity,
      date: parseDateOnlyValue(before.date),
      startTime: before.startTime,
      endTime: before.endTime,
    },
    after: {
      status: updated.status,
      capacity: updated.capacity,
      date: parseDateOnlyValue(updated.date),
      startTime: updated.startTime,
      endTime: updated.endTime,
    },
  });
  return updated;
}

export async function listAdminSessions(
  filters: { classId?: string | null; status?: (typeof SESSION_STATUSES)[number] | null } = {},
  now = new Date(),
) {
  await prisma.$transaction((tx) => expireStaleQrTokens(tx, now));
  const sessions = await prisma.session.findMany({
    where: {
      ...(filters.classId ? { classId: filters.classId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    take: 300,
    include: adminSessionInclude,
  });
  return sessions.map(withQuota);
}

export async function listMemberSessions(memberId: string, now = new Date()) {
  await prisma.$transaction((tx) => expireStaleQrTokens(tx, now));
  const sessions = await prisma.session.findMany({
    where: { status: "SCHEDULED" },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    take: 300,
    include: {
      class: { select: { id: true, jenis: true } },
      attendances: {
        select: {
          memberId: true,
          status: true,
          waktu: true,
          qrToken: { select: { status: true, expiresAt: true } },
        },
      },
    },
  });
  return sessions.map((session) => {
    const active = session.attendances.filter(
      (item) => item.status === "PENDING" || item.status === "APPROVED",
    );
    const own = session.attendances.find((item) => item.memberId === memberId) ?? null;
    return {
      id: session.id,
      classId: session.classId,
      class: session.class,
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      capacity: session.capacity,
      status: session.status,
      quotaUsed: active.length,
      quotaLeft: Math.max(0, session.capacity - active.length),
      ownAttendance: own
        ? {
            status: own.status,
            waktu: own.waktu,
            qrExpiresAt: own.qrToken?.expiresAt ?? null,
          }
        : null,
    };
  });
}

export async function createScheduleChange(
  adminId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const originalSessionId = requiredString(body.originalSessionId, "Sesi asli", { max: 100 });
  const type = requiredEnum(body.type, "Tipe perubahan", SCHEDULE_CHANGE_TYPES);
  const reason = requiredString(body.reason, "Alasan", { min: 3, max: 500 });
  const replacementSessionId = optionalString(body.replacementSessionId, "Sesi pengganti", {
    max: 100,
  });
  const replacementInput = isRecord(body.replacement) ? body.replacement : null;

  if (type === "PINDAH_JADWAL" && !replacementSessionId && !replacementInput) {
    throw new ApiError(422, "Sesi pengganti wajib diisi untuk PINDAH JADWAL.");
  }
  if (type === "LIBUR" && (replacementSessionId || replacementInput)) {
    throw new ApiError(422, "Sesi pengganti tidak boleh diisi untuk LIBUR.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Session" WHERE "id" = ${originalSessionId} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Sesi asli tidak ditemukan.");

    const original = await tx.session.findUnique({
      where: { id: originalSessionId },
      include: { class: { select: { id: true, jenis: true } } },
    });
    if (!original) throw new ApiError(404, "Sesi asli tidak ditemukan.");

    const existingChange = await tx.scheduleChange.findFirst({
      where: { originalSessionId },
      select: { id: true },
    });
    if (existingChange) {
      throw new ApiError(409, "Sesi ini sudah memiliki perubahan jadwal.");
    }

    let replacement: { id: string; date: Date; startTime: string; endTime: string; class: { jenis: string } } | null = null;
    if (type === "PINDAH_JADWAL") {
      if (replacementSessionId) {
        const found = await tx.session.findUnique({
          where: { id: replacementSessionId },
          include: { class: { select: { jenis: true } } },
        });
        if (!found) throw new ApiError(422, "Sesi pengganti tidak ditemukan.");
        if (found.id === original.id) {
          throw new ApiError(422, "Sesi pengganti tidak boleh sama dengan sesi asli.");
        }
        replacement = found;
      } else if (replacementInput) {
        const classId = requiredString(replacementInput.classId, "Kelas pengganti", { max: 100 });
        const date = requiredDateOnly(replacementInput.date, "Tanggal pengganti");
        const startTime = requiredTime(replacementInput.startTime, "Jam mulai pengganti");
        const endTime = requiredTime(replacementInput.endTime, "Jam selesai pengganti");
        normalizeSessionTimes(startTime, endTime);
        const classRow = await tx.class.findUnique({ where: { id: classId } });
        if (!classRow || classRow.status !== "ACTIVE") {
          throw new ApiError(422, "Kelas pengganti tidak ditemukan atau tidak aktif.");
        }
        const created = await tx.session.create({
          data: { classId, date, startTime, endTime, capacity: 20, status: "SCHEDULED" },
          include: { class: { select: { jenis: true } } },
        });
        replacement = created;
      }
    }

    const change = await tx.scheduleChange.create({
      data: {
        originalSessionId,
        type,
        replacementSessionId: replacement?.id ?? null,
        reason,
        adminId,
        createdAt: now,
      },
      include: {
        originalSession: { include: { class: { select: { id: true, jenis: true } } } },
        replacementSession: { include: { class: { select: { id: true, jenis: true } } } },
        admin: { select: { id: true, name: true } },
      },
    });

    const affected = await tx.attendance.findMany({
      where: { sessionId: originalSessionId, status: { in: ["PENDING", "APPROVED"] } },
      select: { memberId: true },
      distinct: ["memberId"],
    });
    if (affected.length > 0) {
      const replacementText = replacement
        ? ` ke ${parseDateOnlyValue(replacement.date)} ${replacement.startTime}-${replacement.endTime} (${replacement.class.jenis})`
        : "";
      await tx.notification.createMany({
        data: affected.map((item) => ({
          memberId: item.memberId,
          type: "SCHEDULE_CHANGE",
          title: replacement
            ? `Sesi ${original.class.jenis} pindah jadwal`
            : `Sesi ${original.class.jenis} diliburkan`,
          body: `Sesi ${parseDateOnlyValue(original.date)} ${original.startTime}-${original.endTime}${replacement ? ` dipindah${replacementText}` : " diliburkan"}. Alasan: ${reason}`,
          referenceId: change.id,
          createdAt: now,
        })),
      });
    }
    return change;
  });

  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "SCHEDULE_CHANGED",
    object: `session:${originalSessionId}`,
    after: {
      scheduleChangeId: result.id,
      type: result.type,
      replacementSessionId: result.replacementSessionId,
    },
  });
  return result;
}

export async function listAdminScheduleChanges() {
  return prisma.scheduleChange.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      originalSession: { include: { class: { select: { id: true, jenis: true } } } },
      replacementSession: { include: { class: { select: { id: true, jenis: true } } } },
      admin: { select: { id: true, name: true } },
    },
  });
}

export async function listMemberSchedule(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { id: true, classId: true },
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");

  const sessions = await prisma.session.findMany({
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    take: 300,
    include: {
      class: { select: { id: true, jenis: true } },
      scheduleChanges: {
        include: {
          replacementSession: {
            include: { class: { select: { id: true, jenis: true } } },
          },
        },
      },
    },
  });
  return {
    classId: member.classId,
    sessions: sessions.map((session) => {
      const { scheduleChanges, ...rest } = session;
      return {
        ...rest,
        scheduleChange: scheduleChanges[0] ?? null,
      };
    }),
  };
}
