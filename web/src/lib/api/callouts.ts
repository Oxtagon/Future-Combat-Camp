import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "./errors";
import { requiredDecision, requiredEnum, requiredString } from "./validation";

const calloutInclude = {
  challenger: {
    select: { id: true, name: true, class: { select: { jenis: true } } },
  },
  opponent: {
    select: { id: true, name: true, class: { select: { jenis: true } } },
  },
  coach: { select: { id: true, name: true } },
  admin: { select: { id: true, name: true } },
} satisfies Prisma.CalloutInclude;

const OPEN_STATUSES = ["PENDING_CONFIRMATION", "PENDING_ADMIN"] as const;

const TYPE_LABEL = {
  TANTANGAN: "Tantangan",
  SPARING: "Sparing",
} as const;

async function assertApprovedMember(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { id: true, name: true, status: true },
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");
  if (member.status !== "APPROVED") {
    throw new ApiError(409, "Akun member belum aktif.");
  }
  return member;
}

export async function listMemberCallouts(memberId: string) {
  const [callouts, opponents, coaches] = await Promise.all([
    prisma.callout.findMany({
      where: {
        OR: [{ challengerId: memberId }, { opponentId: memberId }],
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: calloutInclude,
    }),
    prisma.member.findMany({
      where: { status: "APPROVED", id: { not: memberId } },
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true, class: { select: { jenis: true } } },
    }),
    prisma.coach.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      take: 100,
      select: { id: true, name: true },
    }),
  ]);

  return { callouts, opponents, coaches };
}

export async function listAdminCallouts() {
  return prisma.callout.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: calloutInclude,
  });
}

export async function createCallout(
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const type = requiredEnum(body.type, "Jenis callout", [
    "TANTANGAN",
    "SPARING",
  ] as const);
  const targetType = requiredEnum(body.targetType, "Target callout", [
    "MEMBER",
    "COACH",
  ] as const);
  const targetId = requiredString(body.targetId, "Lawan", { max: 100 });
  const challenger = await assertApprovedMember(memberId);

  if (targetType === "MEMBER") {
    if (targetId === memberId) {
      throw new ApiError(422, "Kamu tidak dapat menantang diri sendiri.");
    }
    const opponent = await prisma.member.findUnique({
      where: { id: targetId },
      select: { id: true, status: true },
    });
    if (!opponent) throw new ApiError(404, "Member lawan tidak ditemukan.");
    if (opponent.status !== "APPROVED") {
      throw new ApiError(409, "Member lawan belum aktif.");
    }
  } else {
    const coach = await prisma.coach.findUnique({
      where: { id: targetId },
      select: { id: true, active: true },
    });
    if (!coach) throw new ApiError(404, "Coach tidak ditemukan.");
    if (!coach.active) throw new ApiError(409, "Coach tidak aktif.");
  }

  const status =
    targetType === "COACH" ? "PENDING_ADMIN" : "PENDING_CONFIRMATION";
  const typeLabel = TYPE_LABEL[type];

  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE`;
    const existing = await tx.callout.findFirst({
      where: {
        challengerId: memberId,
        type,
        targetType,
        status: { in: [...OPEN_STATUSES] },
        ...(targetType === "MEMBER"
          ? { opponentId: targetId }
          : { coachId: targetId }),
      },
      include: calloutInclude,
    });
    if (existing) return { callout: existing, idempotent: true };

    const created = await tx.callout.create({
      data: {
        type,
        targetType,
        status,
        challengerId: memberId,
        opponentId: targetType === "MEMBER" ? targetId : null,
        coachId: targetType === "COACH" ? targetId : null,
      },
      include: calloutInclude,
    });
    if (targetType === "MEMBER") {
      await tx.notification.create({
        data: {
          memberId: targetId,
          type: "CALLOUT",
          title:
            type === "TANTANGAN"
              ? `${challenger.name} menantang kamu`
              : `${challenger.name} mengajak kamu sparing`,
          body: `Kamu menerima ${typeLabel.toLowerCase()} dari ${challenger.name}. Buka menu Callout & Sparing untuk setuju atau tidak; admin akan memverifikasi.`,
          referenceId: created.id,
          createdAt: now,
        },
      });
    }
    await tx.auditLog.create({
      data: {
        actorType: "MEMBER",
        actorId: memberId,
        activity: "CALLOUT_SUBMITTED",
        object: `callout:${created.id}`,
        after: { status: created.status, type, targetType, targetId },
      },
    });
    return { callout: created, idempotent: false };
  });

  return outcome;
}

export async function respondToCallout(
  memberId: string,
  id: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const action = requiredEnum(body.action, "Aksi callout", [
    "CONFIRM",
    "REJECT",
  ] as const);
  const reason =
    action === "REJECT"
      ? requiredString(body.reason, "Alasan penolakan", { min: 3, max: 500 })
      : null;

  const outcome = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Callout" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new ApiError(404, "Callout tidak ditemukan.");
    }
    const callout = await tx.callout.findUnique({
      where: { id },
      include: {
        challenger: { select: { id: true, name: true } },
        opponent: { select: { id: true, name: true } },
        coach: { select: { name: true } },
      },
    });
    if (!callout) throw new ApiError(404, "Callout tidak ditemukan.");
    if (callout.opponentId !== memberId) {
      throw new ApiError(403, "Hanya member yang ditantang yang dapat merespons callout ini.");
    }
    const response =
      action === "CONFIRM" ? ("ACCEPTED" as const) : ("DECLINED" as const);
    if (callout.opponentResponse === response) {
      return { idempotent: true };
    }
    if (callout.status !== "PENDING_CONFIRMATION") {
      throw new ApiError(409, "Callout ini sudah diproses.");
    }

    const typeLabel = TYPE_LABEL[callout.type];
    const opponentName = callout.opponent?.name ?? "Lawan";
    await tx.callout.update({
      where: { id },
      data: {
        status: "PENDING_ADMIN",
        opponentResponse: response,
        opponentRespondedAt: now,
        opponentReason: reason,
      },
    });
    await tx.notification.create({
      data: {
        memberId: callout.challengerId,
        type: "CALLOUT",
        title:
          action === "CONFIRM"
            ? `${opponentName} setuju ${typeLabel.toLowerCase()}`
            : `${opponentName} tidak setuju`,
        body:
          action === "CONFIRM"
            ? `${opponentName} menyetujui ${typeLabel.toLowerCase()}. Menunggu verifikasi admin.`
            : `${opponentName} menolak ${typeLabel.toLowerCase()}. Alasan: ${reason}. Menunggu verifikasi admin.`,
        referenceId: id,
        createdAt: now,
      },
    });
    await tx.auditLog.create({
      data: {
        actorType: "MEMBER",
        actorId: memberId,
        activity:
          action === "CONFIRM"
            ? "CALLOUT_CONFIRMED"
            : "CALLOUT_OPPONENT_DECLINED",
        object: `callout:${id}`,
        before: { status: callout.status },
        after: {
          status: "PENDING_ADMIN",
          response,
          ...(reason ? { reason } : {}),
        },
      },
    });
    return { idempotent: false };
  });

  const callout = await prisma.callout.findUnique({
    where: { id },
    include: calloutInclude,
  });
  if (!callout) throw new ApiError(404, "Callout tidak ditemukan.");
  return { callout, idempotent: outcome.idempotent };
}

export async function decideCallout(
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
      SELECT "id" FROM "Callout" WHERE "id" = ${id} FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new ApiError(404, "Callout tidak ditemukan.");
    }
    const callout = await tx.callout.findUnique({
      where: { id },
      include: {
        challenger: { select: { id: true, name: true } },
        opponent: { select: { id: true, name: true } },
        coach: { select: { name: true } },
      },
    });
    if (!callout) throw new ApiError(404, "Callout tidak ditemukan.");

    if (callout.status === decision && callout.adminId) {
      return { idempotent: true };
    }
    if (callout.status === "PENDING_CONFIRMATION") {
      throw new ApiError(409, "Callout masih menunggu konfirmasi lawan.");
    }
    if (callout.status !== "PENDING_ADMIN") {
      throw new ApiError(409, "Callout ini sudah diputuskan.");
    }

    await tx.callout.update({
      where: { id },
      data: {
        status: decision,
        adminId,
        rejectionReason: reason,
        decidedAt: now,
      },
    });

    const typeLabel = TYPE_LABEL[callout.type];
    const targetName = callout.coach?.name ?? callout.opponent?.name ?? "lawan";
    const recipientIds = [
      callout.challengerId,
      ...(callout.opponentId ? [callout.opponentId] : []),
    ];
    for (const recipientId of recipientIds) {
      await tx.notification.create({
        data: {
          memberId: recipientId,
          type: "CALLOUT",
          title:
            decision === "APPROVED"
              ? "Callout disetujui admin"
              : "Callout ditolak admin",
          body:
            decision === "APPROVED"
              ? `${typeLabel} antara ${callout.challenger.name} dan ${targetName} disetujui admin.`
              : `${typeLabel} antara ${callout.challenger.name} dan ${targetName} ditolak admin. Alasan: ${reason}`,
          referenceId: id,
          createdAt: now,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: adminId,
        activity:
          decision === "APPROVED" ? "CALLOUT_APPROVED" : "CALLOUT_REJECTED",
        object: `callout:${id}`,
        before: { status: callout.status },
        after: { status: decision, ...(reason ? { reason } : {}) },
      },
    });
    return { idempotent: false };
  });

  const callout = await prisma.callout.findUnique({
    where: { id },
    include: calloutInclude,
  });
  if (!callout) throw new ApiError(404, "Callout tidak ditemukan.");
  return { callout, idempotent: outcome.idempotent };
}
