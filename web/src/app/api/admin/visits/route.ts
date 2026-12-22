import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { listAdminVisits } from "@/lib/api/finance";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminVisits());
  } catch (error) {
    return fail(error);
  }
}
