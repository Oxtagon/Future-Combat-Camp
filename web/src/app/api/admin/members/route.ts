import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, queryParam, requireAdmin } from "@/lib/api/http";
import { createMemberByAdmin, listAdminMembers } from "@/lib/api/members";
import { optionalEnum } from "@/lib/api/validation";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const status = optionalEnum(queryParam(request, "status"), "Status", [
      "PENDING",
      "APPROVED",
      "REJECTED",
    ] as const);
    const data = await listAdminMembers({
      status,
      classId: queryParam(request, "classId"),
    });
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const data = await createMemberByAdmin(admin.id, await jsonBody(request));
    return ok(data, 201);
  } catch (error) {
    return fail(error);
  }
}
