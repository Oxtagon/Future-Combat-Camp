import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { hashPassword } from "@/lib/auth/password";
import { ApiError } from "./errors";
import { generateQrToken, QR_TTL_MS, expireStaleQrTokens } from "./qr";
import {
  requiredCategory,
  requiredDateOnly,
  requiredEmail,
  requiredEnum,
  requiredGender,
  requiredInt,
  requiredPassword,
  requiredPhone,
  requiredString,
  startOfUtcDay,
} from "./validation";

export type RegistrationInput = {
  name: string;
  email: string;
  phone: string;
  birthDate: Date;
  gender: string;
  category: "UMUM" | "PELAJAR";
  classId: string;
  password: string;
};

export type VisitInput = {
  name: string;
  contact: string | null;
  birthDate: Date | null;
  gender: string | null;
  groupCount: number | null;
  classId: string;
  category: "UMUM" | "PELAJAR";
};

function assertNotFutureDate(date: Date, field: string): void {
  if (date.getTime() > startOfUtcDay(new Date()).getTime()) {
    throw new ApiError(422, `${field} tidak valid.`);
  }
}

export function validateRegistrationInput(body: Record<string, unknown>): RegistrationInput {
  const name = requiredString(body.name, "Nama", { min: 2, max: 120 });
  const email = requiredEmail(body.email);
  const phone = requiredPhone(body.phone);
  const birthDate = requiredDateOnly(body.birthDate, "Tanggal lahir");
  assertNotFutureDate(birthDate, "Tanggal lahir");
  const gender = requiredGender(body.gender);
  const category = requiredCategory(body.category);
  const classId = requiredString(body.classId, "Kelas", { max: 100 });
  const password = requiredPassword(body.password);
  const passwordConfirm = requiredString(body.passwordConfirm, "Konfirmasi password", {
    min: 8,
    max: 128,
  });
  if (password !== passwordConfirm) {
    throw new ApiError(422, "Konfirmasi password tidak sama.");
  }

  return { name, email, phone, birthDate, gender, category, classId, password };
}

export function validateVisitInput(body: Record<string, unknown>): VisitInput {
  const visitorType =
    body.visitorType === undefined || body.visitorType === null || body.visitorType === ""
      ? "self"
      : requiredEnum(body.visitorType, "Tipe visitor", ["self", "group"] as const);
  const classId = requiredString(body.classId, "Kelas", { max: 100 });
  const category = requiredCategory(body.category);

  if (visitorType === "group") {
    const name = requiredString(body.name, "Nama instansi atau group", { min: 2, max: 120 });
    const groupCount = requiredInt(body.groupCount, "Jumlah orang", { min: 2, max: 1000 });
    return { name, contact: null, birthDate: null, gender: null, groupCount, classId, category };
  }

  const name = requiredString(body.name, "Nama", { min: 2, max: 120 });
  const contact = requiredPhone(body.contact ?? body.phone);
  let birthDate: Date | null = null;
  if (body.birthDate !== undefined && body.birthDate !== null && body.birthDate !== "") {
    birthDate = requiredDateOnly(body.birthDate, "Tanggal lahir");
    assertNotFutureDate(birthDate, "Tanggal lahir");
  }
  const gender = requiredGender(body.gender);
  return { name, contact, birthDate, gender, groupCount: null, classId, category };
}

// PRD FR-07: kelas hanya Boxing dan Muay Thai.
const CAMP_CLASS_NAMES = new Set(["boxing", "muay thai"]);

export async function listActiveClasses() {
  const classes = await prisma.class.findMany({
    where: { status: "ACTIVE" },
    orderBy: { jenis: "asc" },
    select: { id: true, jenis: true, status: true },
  });
  return classes.filter((item) => CAMP_CLASS_NAMES.has(item.jenis.trim().toLowerCase()));
}

async function requireActiveClass(classId: string) {
  const found = await prisma.class.findUnique({ where: { id: classId } });
  if (!found || found.status !== "ACTIVE") {
    throw new ApiError(422, "Kelas tidak ditemukan atau tidak aktif.");
  }
  return found;
}

export async function registerMember(body: Record<string, unknown>) {
  const input = validateRegistrationInput(body);
  await requireActiveClass(input.classId);

  const existing = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError(409, "Email sudah terdaftar.");
  }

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
      select: {
        id: true,
        name: true,
        status: true,
        registeredAt: true,
        class: { select: { id: true, jenis: true } },
      },
    });

    await tryRecordAuditLog({
      actorType: "SYSTEM",
      actorId: "public",
      activity: "MEMBER_REGISTERED",
      object: `member:${member.id}`,
      after: { id: member.id, status: member.status },
    });
    return member;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ApiError(409, "Email sudah terdaftar.");
    }
    throw error;
  }
}

export async function getRegistrationStatus(id: string) {
  const member = await prisma.member.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      status: true,
      registeredAt: true,
      class: { select: { id: true, jenis: true } },
    },
  });
  if (!member) throw new ApiError(404, "Pendaftaran tidak ditemukan.");
  return member;
}

export async function createVisitAndQr(
  body: Record<string, unknown>,
  now = new Date(),
) {
  const input = validateVisitInput(body);
  await requireActiveClass(input.classId);

  const token = generateQrToken("VIS");
  const expiresAt = new Date(now.getTime() + QR_TTL_MS);

  const result = await prisma.$transaction(async (tx) => {
    const visit = await tx.visit.create({
      data: {
        name: input.name,
        contact: input.contact,
        birthDate: input.birthDate,
        gender: input.gender,
        groupCount: input.groupCount,
        classId: input.classId,
        category: input.category,
        status: "PENDING",
        createdAt: now,
      },
      include: { class: { select: { id: true, jenis: true } } },
    });
    const qr = await tx.qrToken.create({
      data: {
        token,
        type: "VISIT",
        referenceId: visit.id,
        status: "PENDING",
        createdAt: now,
        expiresAt,
      },
      select: { token: true, status: true, createdAt: true, expiresAt: true },
    });
    return { visit, qr };
  });

  await tryRecordAuditLog({
    actorType: "SYSTEM",
    actorId: "public",
    activity: "VISIT_CREATED",
    object: `visit:${result.visit.id}`,
    after: { id: result.visit.id, status: result.visit.status },
  });
  return result;
}

export async function getVisitStatus(id: string, now = new Date()) {
  await prisma.$transaction((tx) => expireStaleQrTokens(tx, now));
  const visit = await prisma.visit.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      contact: true,
      groupCount: true,
      category: true,
      status: true,
      createdAt: true,
      class: { select: { id: true, jenis: true } },
    },
  });
  if (!visit) throw new ApiError(404, "Visit tidak ditemukan.");
  return visit;
}
