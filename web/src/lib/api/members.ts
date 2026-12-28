import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { hashPassword } from "@/lib/auth/password";
import { membershipTrainingSessions, renewalAmount } from "@/lib/member";
import { ApiError } from "./errors";
import { expireMemberPasses } from "./membership";
import {
  optionalString,
  parseDateOnlyValue,
  requiredCategory,
  requiredDateOnly,
  requiredDecision,
  requiredEmail,
  requiredInt,
  requiredPhone,
  requiredString,
  membershipPeriod,
  startOfUtcDay,
  addDays,
} from "./validation";
import { validateRegistrationInput } from "./public";

export const adminMemberSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  birthDate: true,
  gender: true,
  category: true,
  classId: true,
  registeredAt: true,
  status: true,
  trainingSessions: true,
  class: { select: { id: true, jenis: true } },
  account: {
    select: { id: true, email: true, username: true, status: true },
  },
  memberships: {
    orderBy: { endDate: "desc" },
    select: { id: true, startDate: true, endDate: true, status: true },
  },
} satisfies Prisma.MemberSelect;

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

export async function createMemberByAdmin(
  adminId: string,
  body: Record<string, unknown>,
) {
  const input = validateRegistrationInput({
    ...body,
    passwordConfirm: body.passwordConfirm ?? body.password,
  });
  const usernameRaw = optionalString(body.username, "Username", { max: 30 });
  const username = usernameRaw ? usernameRaw.toLowerCase() : null;
  if (username && !USERNAME_PATTERN.test(username)) {
    throw new ApiError(422, "Username hanya boleh huruf kecil, angka, titik, garis bawah, atau strip (3-30 karakter).");
  }

  const classRow = await prisma.class.findUnique({ where: { id: input.classId } });
  if (!classRow || classRow.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }

  const duplicate = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: input.email, mode: "insensitive" } },
        ...(username ? [{ username: { equals: username, mode: "insensitive" as const } }] : []),
      ],
    },
    select: { id: true },
  });
  if (duplicate) throw new ApiError(409, "Email atau username sudah terdaftar.");

  try {
    const userId = randomUUID();
    const passwordHash = await hashPassword(input.password);
    const member = await prisma.member.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        birthDate: input.birthDate,
        gender: input.gender,
        category: input.category,
        classId: input.classId,
        status: "PENDING",
        account: {
          create: {
            id: userId,
            name: input.name,
            email: input.email,
            username,
            displayUsername: username,
            role: "MEMBER",
            status: "PENDING",
            accounts: {
              create: {
                accountId: userId,
                providerId: "credential",
                password: passwordHash,
              },
            },
          },
        },
      },
      select: adminMemberSelect,
    });
    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: adminId,
      activity: "MEMBER_CREATED",
      object: `member:${member.id}`,
      after: { id: member.id, status: member.status, classId: member.classId },
    });
    return member;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Email atau username sudah terdaftar.");
    }
    throw error;
  }
}

export async function extendMemberMembership(
  adminId: string,
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const packageMonths = requiredInt(body.packageMonths, "Paket", { min: 1, max: 12 });
  const paymentMethod =
    optionalString(body.paymentMethod, "Metode pembayaran", { max: 80 }) ??
    "Tunai di camp";
  const category =
    optionalString(body.category, "Kategori transaksi", { max: 100 }) ??
    "Perpanjangan Membership";

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Member tidak ditemukan.");

    const member = await tx.member.findUnique({
      where: { id: memberId },
      include: { memberships: { orderBy: { endDate: "desc" } } },
    });
    if (!member) throw new ApiError(404, "Member tidak ditemukan.");
    if (member.status !== "APPROVED") {
      throw new ApiError(409, "Member belum aktif. Setujui pendaftaran dulu di halaman Verifikasi.");
    }

    const today = startOfUtcDay(now);
    const latest = member.memberships[0];
    const start =
      latest && startOfUtcDay(latest.endDate) >= today
        ? addDays(startOfUtcDay(latest.endDate), 1)
        : today;
    const period = membershipPeriod(start, packageMonths);
    const amount = renewalAmount(member.category, packageMonths);
    const addedSessions = membershipTrainingSessions(packageMonths);

    await tx.member.update({
      where: { id: memberId },
      data: { trainingSessions: { increment: addedSessions } },
    });
    const transaction = await tx.transaction.create({
      data: {
        type: "MEMBERSHIP",
        referenceId: memberId,
        category,
        amount,
        paymentMethod,
        status: "PAID",
        confirmedAt: now,
      },
    });
    const membership = await tx.membership.create({
      data: {
        memberId,
        startDate: period.startDate,
        endDate: period.endDate,
        status: "ACTIVE",
      },
    });
    return { transaction, membership };
  });

  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "MEMBER_MEMBERSHIP_EXTENDED",
    object: `member:${memberId}`,
    after: {
      membershipId: result.membership.id,
      transactionId: result.transaction.id,
      packageMonths,
      amount: result.transaction.amount,
      startDate: parseDateOnlyValue(result.membership.startDate),
      endDate: parseDateOnlyValue(result.membership.endDate),
    },
  });

  return {
    member: await getAdminMember(memberId),
    membership: result.membership,
    transaction: result.transaction,
  };
}

export async function adjustMemberTrainingSessions(
  adminId: string,
  memberId: string,
  body: Record<string, unknown>,
) {
  const delta = requiredInt(body.delta, "Perubahan sesi latihan", { min: -1000, max: 1000 });
  if (delta === 0) {
    throw new ApiError(422, "Perubahan sesi latihan tidak boleh nol.");
  }

  const member = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Member tidak ditemukan.");

    const current = await tx.member.findUnique({
      where: { id: memberId },
      select: { trainingSessions: true },
    });
    if (!current) throw new ApiError(404, "Member tidak ditemukan.");
    const next = current.trainingSessions + delta;
    if (next < 0) {
      throw new ApiError(409, "Sesi latihan tidak boleh kurang dari 0.");
    }
    return tx.member.update({
      where: { id: memberId },
      data: { trainingSessions: next },
      select: adminMemberSelect,
    });
  });

  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "MEMBER_TRAINING_SESSIONS_ADJUSTED",
    object: `member:${memberId}`,
    before: { trainingSessions: member.trainingSessions - delta },
    after: { trainingSessions: member.trainingSessions, delta },
  });

  return member;
}

export async function listAdminMembers(filters: {
  status?: "PENDING" | "APPROVED" | "REJECTED" | null;
  classId?: string | null;
}) {
  return prisma.member.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.classId ? { classId: filters.classId } : {}),
    },
    orderBy: { registeredAt: "desc" },
    take: 200,
    select: adminMemberSelect,
  });
}

export async function getAdminMember(id: string) {
  const member = await prisma.member.findUnique({
    where: { id },
    select: adminMemberSelect,
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");
  return member;
}

export async function getMemberProfile(memberId: string, now = new Date()) {
  await expireMemberPasses(prisma, memberId, now);
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: adminMemberSelect,
  });
  if (!member) throw new ApiError(404, "Member tidak ditemukan.");
  return member;
}

export async function updateMemberProfile(
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const data: Prisma.MemberUpdateInput = {};
  let nextName: string | undefined;
  if (body.name !== undefined) {
    nextName = requiredString(body.name, "Nama", { min: 2, max: 120 });
    data.name = nextName;
  }
  if (body.phone !== undefined) {
    data.phone = requiredPhone(body.phone);
  }
  if (body.birthDate !== undefined) {
    const birthDate = requiredDateOnly(body.birthDate, "Tanggal lahir");
    if (birthDate.getTime() > startOfUtcDay(now).getTime()) {
      throw new ApiError(422, "Tanggal lahir tidak valid.");
    }
    data.birthDate = birthDate;
  }
  if (body.category !== undefined) {
    data.category = requiredCategory(body.category);
  }
  const nextEmail = body.email !== undefined ? requiredEmail(body.email) : null;
  if (Object.keys(data).length === 0 && !nextEmail) {
    throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
  }

  const existing = await prisma.member.findUnique({
    where: { id: memberId },
    include: { account: true },
  });
  if (!existing) throw new ApiError(404, "Member tidak ditemukan.");

  if (nextEmail) {
    const duplicate = await prisma.user.findFirst({
      where: {
        email: { equals: nextEmail, mode: "insensitive" },
        ...(existing.account ? { id: { not: existing.account.id } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) throw new ApiError(409, "Email sudah digunakan akun lain.");
    if (nextEmail !== existing.email.toLowerCase()) {
      data.email = nextEmail;
    }
  }

  const accountUpdate: { email?: string; name?: string } = {};
  if (existing.account) {
    if (
      nextEmail &&
      nextEmail !== existing.account.email.toLowerCase()
    ) {
      accountUpdate.email = nextEmail;
    }
    if (nextName && nextName !== existing.account.name) {
      accountUpdate.name = nextName;
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (Object.keys(data).length > 0) {
        await tx.member.update({ where: { id: memberId }, data });
      }
      if (existing.account && Object.keys(accountUpdate).length > 0) {
        await tx.user.update({
          where: { id: existing.account.id },
          data: accountUpdate,
        });
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Email sudah digunakan akun lain.");
    }
    throw error;
  }

  await tryRecordAuditLog({
    actorType: "MEMBER",
    actorId: memberId,
    activity: "MEMBER_PROFILE_UPDATED",
    object: `member:${memberId}`,
    after: { fields: Object.keys(data).concat(nextEmail ? ["account.email"] : []) },
  });
  return getMemberProfile(memberId, now);
}

export async function decideMemberRegistration(
  adminId: string,
  memberId: string,
  body: Record<string, unknown>,
  now = new Date(),
) {
  const decision = requiredDecision(body.decision);
  const reason =
    decision === "REJECTED"
      ? requiredString(body.reason, "Alasan penolakan", { min: 3, max: 500 })
      : null;
  const category =
    decision === "APPROVED" ? (optionalString(body.category, "Kategori transaksi", { max: 100 }) ?? "Membership") : null;

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Member" WHERE "id" = ${memberId} FOR UPDATE
    `;
    if (locked.length === 0) throw new ApiError(404, "Pendaftaran tidak ditemukan.");

    const existing = await tx.member.findUnique({
      where: { id: memberId },
      include: {
        account: true,
        memberships: { orderBy: { endDate: "desc" } },
      },
    });
    if (!existing) throw new ApiError(404, "Pendaftaran tidak ditemukan.");

    if (existing.status === decision) {
      const transaction =
        decision === "APPROVED"
          ? await tx.transaction.findFirst({
              where: { type: "MEMBERSHIP", referenceId: memberId },
              orderBy: { confirmedAt: "desc" },
            })
          : null;
      return {
        status: existing.status,
        membership: existing.memberships[0] ?? null,
        transaction,
        idempotent: true,
      };
    }
    if (existing.status !== "PENDING") {
      throw new ApiError(409, "Pendaftaran ini sudah diputuskan.");
    }

    if (decision === "REJECTED") {
      await tx.member.update({ where: { id: memberId }, data: { status: "REJECTED" } });
      await tx.user.updateMany({
        where: { memberId },
        data: { status: "REJECTED" },
      });
      return { status: "REJECTED" as const, membership: null, transaction: null, idempotent: false };
    }

    const today = startOfUtcDay(now);
    const latest = existing.memberships[0];
    const start = latest && startOfUtcDay(latest.endDate) >= today
      ? addDays(startOfUtcDay(latest.endDate), 1)
      : today;
    const period = membershipPeriod(start, 1);

    await tx.member.update({
      where: { id: memberId },
      data: {
        status: "APPROVED",
        trainingSessions: { increment: membershipTrainingSessions(1) },
      },
    });
    await tx.user.updateMany({
      where: { memberId },
      data: { status: "APPROVED" },
    });
    const membership = await tx.membership.create({
      data: {
        memberId,
        startDate: period.startDate,
        endDate: period.endDate,
        status: "ACTIVE",
      },
    });
    const transaction = await tx.transaction.create({
      data: {
        type: "MEMBERSHIP",
        referenceId: memberId,
        category: category ?? "Membership",
        amount: renewalAmount(existing.category, 1),
        paymentMethod: "Tunai di camp",
        status: "PAID",
        confirmedAt: now,
      },
    });
    return {
      status: "APPROVED" as const,
      membership,
      transaction,
      idempotent: false,
    };
  });

  if (!result.idempotent) {
    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: adminId,
      activity: decision === "APPROVED" ? "MEMBER_APPROVED" : "MEMBER_REJECTED",
      object: `member:${memberId}`,
      before: { status: "PENDING" },
      after: {
        status: decision,
        ...(reason ? { reason } : {}),
        ...(result.transaction ? { transactionId: result.transaction.id, amount: result.transaction.amount } : {}),
      },
    });
  }

  return {
    member: await getAdminMember(memberId),
    membership: result.membership,
    transaction: result.transaction,
    idempotent: result.idempotent,
  };
}
