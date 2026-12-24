import { fail, ok, requireSuperAdmin } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return ok(logs);
  } catch (error) {
    return fail(error);
  }
}
