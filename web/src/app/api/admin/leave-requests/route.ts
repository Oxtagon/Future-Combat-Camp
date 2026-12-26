import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { listAdminLeaveRequests } from "@/lib/api/requests";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminLeaveRequests());
  } catch (error) {
    return fail(error);
  }
}
