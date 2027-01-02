import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "./errors";
import {
  optionalString,
  requiredEmail,
  requiredInt,
  requiredPassword,
  requiredString,
} from "./validation";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
const COACH_SETTINGS_ID = "default";

const coachSelect = {
  id: true,
  name: true,
  classId: true,
  active: true,
  createdAt: true,
  class: { select: { id: true, jenis: true } },
  account: { select: { id: true, email: true, username: true, status: true } },
} satisfies Prisma.CoachSelect;

const settingsSelect = {
  campLatitude: true,
  campLongitude: true,
  tariffPerParticipant: true,
  updatedAt: true,
  updatedBy: { select: { id: true, name: true } },
} satisfies Prisma.CoachSettingSelect;

function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") {
    throw new ApiError(422, `${field} harus berupa boolean.`);
  }
  return value;
}

function optionalUsername(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  const username = optionalString(value, "Username", { max: 30 });
  if (!username) return null;
  const normalized = username.toLowerCase();
  if (!USERNAME_PATTERN.test(normalized)) {
    throw new ApiError(
      422,
      "Username hanya boleh huruf kecil, angka, titik, garis bawah, atau strip (3-30 karakter).",
    );
  }
  return normalized;
}

function coordinate(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number | null {
  if (value === null || value === "") return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
  return value;
}

async function requireActiveClass(classId: string) {
  const classRow = await prisma.class.findUnique({
    where: { id: classId },
    select: { id: true, status: true },
  });
  if (!classRow || classRow.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }
  return classRow;
}

async function requireUniqueAccount(
  email: string | undefined,
  username: string | null | undefined,
  excludeUserId?: string,
) {
  const conditions: Prisma.UserWhereInput[] = [];
  if (email) {
    conditions.push({ email: { equals: email, mode: "insensitive" } });
  }
  if (username) {
    conditions.push({ username: { equals: username, mode: "insensitive" } });
  }
  if (conditions.length === 0) return;
  const duplicate = await prisma.user.findFirst({
    where: {
      OR: conditions,
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) throw new ApiError(409, "Email atau username sudah terdaftar.");
}

export async function getCoachSettings() {
  const setting = await prisma.coachSetting.findUnique({
    where: { id: COACH_SETTINGS_ID },
    select: settingsSelect,
  });
  return (
    setting ?? {
      campLatitude: null,
      campLongitude: null,
      tariffPerParticipant: 0,
      updatedAt: null,
      updatedBy: null,
    }
  );
}

export async function updateCoachSettings(
  adminId: string,
  body: Record<string, unknown>,
) {
  const data: Prisma.CoachSettingUncheckedUpdateInput = {};
  let updated = false;

  if (body.tariffPerParticipant !== undefined) {
    data.tariffPerParticipant = requiredInt(
      body.tariffPerParticipant,
      "Tarif per peserta",
      { min: 0, max: 100_000_000 },
    );
    updated = true;
  }

  if (
    body.campLatitude !== undefined ||
    body.campLongitude !== undefined
  ) {
    const latitude = coordinate(body.campLatitude, "Latitude camp", -90, 90);
    const longitude = coordinate(body.campLongitude, "Longitude camp", -180, 180);
    if ((latitude === null) !== (longitude === null)) {
      throw new ApiError(422, "Latitude dan longitude harus diisi berpasangan.");
    }
    data.campLatitude = latitude;
    data.campLongitude = longitude;
    updated = true;
  }

  if (!updated) {
    throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
  }
  data.updatedById = adminId;

  await prisma.coachSetting.upsert({
    where: { id: COACH_SETTINGS_ID },
    update: data,
    create: {
      id: COACH_SETTINGS_ID,
      campLatitude:
        typeof data.campLatitude === "number" ? data.campLatitude : null,
      campLongitude:
        typeof data.campLongitude === "number" ? data.campLongitude : null,
      tariffPerParticipant:
        typeof data.tariffPerParticipant === "number"
          ? data.tariffPerParticipant
          : 0,
      updatedById: adminId,
    },
  });

  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "COACH_SETTINGS_UPDATED",
    object: "coachSetting:default",
    after: {
      campLatitude: data.campLatitude ?? undefined,
      campLongitude: data.campLongitude ?? undefined,
      tariffPerParticipant: data.tariffPerParticipant ?? undefined,
    },
  });

  return getCoachSettings();
}

export async function listCoaches() {
  return prisma.coach.findMany({
    orderBy: { name: "asc" },
    select: coachSelect,
  });
}

export async function getCoach(coachId: string) {
  const coach = await prisma.coach.findUnique({
    where: { id: coachId },
    select: coachSelect,
  });
  if (!coach) throw new ApiError(404, "Coach tidak ditemukan.");
  return coach;
}

export async function createCoach(
  adminId: string,
  body: Record<string, unknown>,
) {
  const name = requiredString(body.name, "Nama coach", { min: 2, max: 120 });
  const email = requiredEmail(body.email);
  const password = requiredPassword(body.password);
  const username = optionalUsername(body.username) ?? null;
  const classId = requiredString(body.classId, "Kelas", { max: 100 });
  const active = optionalBoolean(body.active, "Status aktif") ?? true;

  await requireActiveClass(classId);
  await requireUniqueAccount(email, username);

  const userId = randomUUID();
  const passwordHash = await hashPassword(password);
  try {
    const coach = await prisma.coach.create({
      data: {
        name,
        classId,
        active,
        account: {
          create: {
            id: userId,
            name,
            email,
            username,
            displayUsername: username,
            role: "COACH",
            status: active ? "ACTIVE" : "INACTIVE",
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
      select: coachSelect,
    });

    await tryRecordAuditLog({
      actorType: "ADMIN",
      actorId: adminId,
      activity: "COACH_CREATED",
      object: `coach:${coach.id}`,
      after: {
        name: coach.name,
        classId: coach.classId,
        active: coach.active,
        accountId: userId,
      },
    });
    return coach;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Nama coach, email, atau username sudah digunakan.");
    }
    throw error;
  }
}

export async function updateCoach(
  adminId: string,
  coachId: string,
  body: Record<string, unknown>,
) {
  const coach = await prisma.coach.findUnique({
    where: { id: coachId },
    include: { account: true },
  });
  if (!coach) throw new ApiError(404, "Coach tidak ditemukan.");

  const nextName =
    body.name !== undefined
      ? requiredString(body.name, "Nama coach", { min: 2, max: 120 })
      : undefined;
  const classId =
    body.classId !== undefined
      ? requiredString(body.classId, "Kelas", { max: 100 })
      : undefined;
  const active = optionalBoolean(body.active, "Status aktif");
  const email =
    body.email !== undefined ? requiredEmail(body.email) : undefined;
  const username = optionalUsername(body.username);
  const password =
    body.password !== undefined && body.password !== null && body.password !== ""
      ? requiredPassword(body.password)
      : undefined;
  const hasAccountInput =
    email !== undefined || username !== undefined || password !== undefined;

  if (
    nextName === undefined &&
    classId === undefined &&
    active === undefined &&
    !hasAccountInput
  ) {
    throw new ApiError(422, "Tidak ada perubahan yang dikirim.");
  }
  if (classId !== undefined) await requireActiveClass(classId);

  const account = coach.account;
  if (!account && hasAccountInput) {
    if (!email) throw new ApiError(422, "Email wajib diisi untuk membuat akun coach.");
    if (!password) {
      throw new ApiError(422, "Kata sandi awal wajib diisi untuk membuat akun coach.");
    }
  }
  await requireUniqueAccount(
    email,
    username === undefined ? undefined : username,
    account?.id,
  );

  const finalName = nextName ?? coach.name;
  const finalActive = active ?? coach.active;
  const passwordHash = password ? await hashPassword(password) : undefined;
  const userId = account?.id ?? randomUUID();

  try {
    await prisma.$transaction(async (tx) => {
      await tx.coach.update({
        where: { id: coachId },
        data: {
          ...(nextName !== undefined ? { name: nextName } : {}),
          ...(classId !== undefined ? { classId } : {}),
          ...(active !== undefined ? { active } : {}),
        },
      });

      if (account) {
        const accountData: Prisma.UserUncheckedUpdateInput = {};
        if (email !== undefined) accountData.email = email;
        if (username !== undefined) {
          accountData.username = username;
          accountData.displayUsername = username;
        }
        if (nextName !== undefined) accountData.name = nextName;
        if (active !== undefined) {
          accountData.status = finalActive ? "ACTIVE" : "INACTIVE";
        }
        if (Object.keys(accountData).length > 0) {
          await tx.user.update({
            where: { id: account.id },
            data: accountData,
          });
        }
        if (passwordHash) {
          const updated = await tx.account.updateMany({
            where: { userId: account.id, providerId: "credential" },
            data: { password: passwordHash },
          });
          if (updated.count === 0) {
            await tx.account.create({
              data: {
                accountId: account.id,
                providerId: "credential",
                userId: account.id,
                password: passwordHash,
              },
            });
          }
        }
      } else if (hasAccountInput && email && passwordHash) {
        await tx.user.create({
          data: {
            id: userId,
            coachId,
            name: finalName,
            email: email,
            username: username ?? null,
            displayUsername: username ?? null,
            role: "COACH",
            status: finalActive ? "ACTIVE" : "INACTIVE",
            accounts: {
              create: {
                accountId: userId,
                providerId: "credential",
                password: passwordHash,
              },
            },
          },
        });
      }
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Nama coach, email, atau username sudah digunakan.");
    }
    throw error;
  }

  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "COACH_UPDATED",
    object: `coach:${coachId}`,
    before: {
      name: coach.name,
      classId: coach.classId,
      active: coach.active,
    },
    after: {
      name: finalName,
      classId: classId ?? coach.classId,
      active: finalActive,
      accountId: account?.id ?? (hasAccountInput ? userId : null),
    },
  });

  return getCoach(coachId);
}

export async function getCoachProfile(coachId: string) {
  return getCoach(coachId);
}
