import type { NextRequest } from "next/server";
import { fail, ok, queryParam, requireAdmin } from "@/lib/api/http";
import { ATTENDANCE_STATUSES, listAdminAttendance } from "@/lib/api/attendance";
import { optionalEnum } from "@/lib/api/validation";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const status = optionalEnum(queryParam(request, "status"), "Status absensi", ATTENDANCE_STATUSES);
    return ok(
      await listAdminAttendance({
        sessionId: queryParam(request, "sessionId"),
        classId: queryParam(request, "classId"),
        status,
      }),
    );
  } catch (error) {
    return fail(error);
  }
}
