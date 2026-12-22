import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, queryParam, requireAdmin } from "@/lib/api/http";
import { createSession, listAdminSessions } from "@/lib/api/scheduling";
import { optionalEnum } from "@/lib/api/validation";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const status = optionalEnum(queryParam(request, "status"), "Status sesi", [
      "SCHEDULED",
      "COMPLETED",
      "CANCELLED",
    ] as const);
    return ok(
      await listAdminSessions({
        classId: queryParam(request, "classId"),
        status,
      }),
    );
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    return ok(await createSession(admin.id, await jsonBody(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
