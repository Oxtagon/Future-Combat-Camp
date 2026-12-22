import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { listAdminRenewals } from "@/lib/api/requests";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminRenewals());
  } catch (error) {
    return fail(error);
  }
}
