import { prisma } from "@/lib/db/prisma";
import { tryRecordAuditLog } from "@/lib/auth/audit";
import { ApiError } from "./errors";
import {
  optionalEnum,
  optionalString,
  parseDateOnlyValue,
  requiredDateOnly,
  requiredEnum,
  requiredInt,
  requiredString,
} from "./validation";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile, unlink, readFile } from "node:fs/promises";
import { join } from "node:path";

const TRANSACTION_TYPES = ["MEMBERSHIP", "VISIT"] as const;
const TRANSACTION_STATUSES = ["PENDING", "PAID"] as const;

const EXPENSE_CATEGORIES = [
  "Sewa tempat",
  "Listrik dan air",
  "Peralatan",
  "Pelatih",
  "Lainnya",
] as const;

const UPLOAD_DIR = join(process.cwd(), "uploads", "expenses");
const MAX_PROOF_BYTES = 2 * 1024 * 1024;
const ALLOWED_PROOF: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

async function ensureUploadDir() {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

function proofExtension(filename: string): string | null {
  const dot = filename.lastIndexOf(".");
  if (dot < 0) return null;
  return filename.slice(dot).toLowerCase();
}

export async function saveProofFile(file: File): Promise<string> {
  const mime = file.type;
  const ext = proofExtension(file.name);
  if (!ext || !ALLOWED_PROOF[mime] || ALLOWED_PROOF[mime] !== ext) {
    throw new ApiError(422, "Bukti harus berupa JPG, PNG, WebP, atau PDF.");
  }
  if (file.size > MAX_PROOF_BYTES) {
    throw new ApiError(422, "Bukti maksimal 2 MB.");
  }
  await ensureUploadDir();
  const name = `${randomBytes(12).toString("hex")}${ext}`;
  const path = join(UPLOAD_DIR, name);
  const bytes = await file.arrayBuffer();
  await writeFile(path, Buffer.from(bytes));
  return name;
}

export async function getProofFile(filename: string): Promise<{ bytes: Buffer; mime: string }> {
  const ext = proofExtension(filename);
  if (!ext || !Object.values(ALLOWED_PROOF).includes(ext)) {
    throw new ApiError(404, "Bukti tidak ditemukan.");
  }
  const path = join(UPLOAD_DIR, filename);
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    throw new ApiError(404, "Bukti tidak ditemukan.");
  }
  const mime = ALLOWED_PROOF[ext] === ".pdf" ? "application/pdf" : `image/${ext.slice(1)}`;
  return { bytes, mime };
}

export async function listExpenses() {
  return prisma.expense.findMany({
    orderBy: { date: "desc" },
    take: 200,
    include: { admin: { select: { id: true, name: true } } },
  });
}

export async function createExpense(adminId: string, body: Record<string, unknown>, proofFile?: File) {
  const date = requiredDateOnly(body.date, "Tanggal");
  const category = requiredEnum(body.category, "Kategori", EXPENSE_CATEGORIES);
  const description = requiredString(body.description, "Deskripsi", { min: 2, max: 500 });
  const amount = requiredInt(body.amount, "Nominal", { min: 1 });

  let proof: string | null = null;
  if (proofFile) proof = await saveProofFile(proofFile);

  const expense = await prisma.expense.create({
    data: { date, category, description, amount, proof, adminId },
    include: { admin: { select: { id: true, name: true } } },
  });
  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "EXPENSE_CREATED",
    object: `expense:${expense.id}`,
    after: { date: parseDateOnlyValue(date), category, amount, proof },
  });
  return expense;
}

export async function deleteProofFile(filename: string): Promise<void> {
  try {
    await unlink(join(UPLOAD_DIR, filename));
  } catch {
    // file already gone
  }
}

export async function createManualTransaction(adminId: string, body: Record<string, unknown>) {
  const type = requiredEnum(body.type, "Tipe transaksi", TRANSACTION_TYPES);
  const amount = requiredInt(body.amount, "Nominal", { min: 1 });
  const note = optionalString(body.note, "Catatan", { max: 500 });

  const transaction = await prisma.transaction.create({
    data: {
      type,
      referenceId: "manual",
      category: note ?? (type === "MEMBERSHIP" ? "Membership" : "Visit"),
      amount,
      paymentMethod: "Tunai di camp",
      status: "PAID",
      confirmedAt: new Date(),
    },
  });
  await tryRecordAuditLog({
    actorType: "ADMIN",
    actorId: adminId,
    activity: "TRANSACTION_CREATED",
    object: `transaction:${transaction.id}`,
    after: { type, referenceId: "manual", category: transaction.category, amount },
  });
  return transaction;
}

export async function listTransactions(filters: {
  type?: (typeof TRANSACTION_TYPES)[number] | null;
  status?: (typeof TRANSACTION_STATUSES)[number] | null;
  from?: string | null;
  to?: string | null;
}) {
  const from = filters.from ? requiredDateOnly(filters.from, "Tanggal mulai") : null;
  const to = filters.to ? requiredDateOnly(filters.to, "Tanggal akhir") : null;
  if (from && to && from > to) {
    throw new ApiError(422, "Tanggal mulai tidak boleh setelah tanggal akhir.");
  }
  const rows = await prisma.transaction.findMany({
    where: {
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(from || to
        ? {
            confirmedAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lt: new Date(to.getTime() + 24 * 60 * 60 * 1000) } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ confirmedAt: "desc" }, { id: "desc" }],
    take: 200,
  });
  const visitIds = [
    ...new Set(
      rows
        .filter((row) => row.type === "VISIT" && row.referenceId !== "manual")
        .map((row) => row.referenceId),
    ),
  ];
  const visits =
    visitIds.length > 0
      ? await prisma.visit.findMany({
          where: { id: { in: visitIds } },
          select: {
            id: true,
            name: true,
            groupCount: true,
            category: true,
            class: { select: { jenis: true } },
          },
        })
      : [];
  const visitById = new Map(visits.map((visit) => [visit.id, visit]));

  const membershipIds = [
    ...new Set(
      rows
        .filter((row) => row.type === "MEMBERSHIP" && row.referenceId !== "manual")
        .map((row) => row.referenceId),
    ),
  ];
  const members =
    membershipIds.length > 0
      ? await prisma.member.findMany({
          where: { id: { in: membershipIds } },
          select: {
            id: true,
            name: true,
            category: true,
            class: { select: { jenis: true } },
          },
        })
      : [];
  const renewals =
    membershipIds.length > 0
      ? await prisma.renewal.findMany({
          where: { id: { in: membershipIds } },
          select: {
            id: true,
            member: { select: { name: true, category: true } },
            class: { select: { jenis: true } },
          },
        })
      : [];
  const membershipById = new Map<
    string,
    { memberName: string; category: "UMUM" | "PELAJAR"; class: { jenis: string } }
  >();
  for (const member of members) {
    membershipById.set(member.id, {
      memberName: member.name,
      category: member.category,
      class: member.class,
    });
  }
  for (const renewal of renewals) {
    membershipById.set(renewal.id, {
      memberName: renewal.member.name,
      category: renewal.member.category,
      class: renewal.class,
    });
  }

  return rows.map((row) => ({
    ...row,
    visit:
      row.type === "VISIT" ? (visitById.get(row.referenceId) ?? null) : null,
    membership:
      row.type === "MEMBERSHIP"
        ? (membershipById.get(row.referenceId) ?? null)
        : null,
  }));
}

export function parseTransactionFilters(url: URL) {
  return {
    type: optionalEnum(url.searchParams.get("type"), "Tipe transaksi", TRANSACTION_TYPES),
    status: optionalEnum(url.searchParams.get("status"), "Status transaksi", TRANSACTION_STATUSES),
    from: url.searchParams.get("from")?.trim() || null,
    to: url.searchParams.get("to")?.trim() || null,
  };
}

export async function listAdminVisits() {
  return prisma.visit.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { class: { select: { id: true, jenis: true } } },
  });
}
