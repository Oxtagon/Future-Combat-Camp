import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { listAdminCallouts } from "@/lib/api/callouts";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminCallouts());
  } catch (error) {
    return fail(error);
  }
}
