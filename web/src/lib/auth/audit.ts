import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  toAuditAccountSnapshot,
  type AuthAccount,
} from "./accounts";

export type AuditActorType = "ADMIN" | "MEMBER" | "COACH" | "SYSTEM";

export type AuditLogInput = {
  actorType: AuditActorType;
  actorId: string;
  activity: string;
  object: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
};

export function accountAuditSnapshot(account: AuthAccount) {
  return toAuditAccountSnapshot(account);
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorType: input.actorType,
      actorId: input.actorId,
      activity: input.activity,
      object: input.object,
      before: input.before ?? undefined,
      after: input.after ?? undefined,
    },
  });
}

/** Audit log tidak boleh membuat login gagal hanya karena pencatatan bermasalah. */
export async function tryRecordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await recordAuditLog(input);
  } catch (error) {
    console.error("Gagal menulis audit log:", error);
  }
}
