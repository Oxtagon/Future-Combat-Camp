import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { getAdminDashboard } from "@/lib/api/dashboard";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await getAdminDashboard());
  } catch (error) {
    return fail(error);
  }
}
