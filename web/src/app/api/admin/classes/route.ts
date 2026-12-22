import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { createClass, listAdminClasses } from "@/lib/api/scheduling";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listAdminClasses());
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    return ok(await createClass(admin.id, await jsonBody(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
