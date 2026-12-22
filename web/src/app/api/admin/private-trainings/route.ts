import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { listAdminPrivateTrainings } from "@/lib/api/requests";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminPrivateTrainings());
  } catch (error) {
    return fail(error);
  }
}
