import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireSuperAdmin } from "@/lib/api/http";
import { createCoach, listCoaches } from "@/lib/api/coaches";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    return ok(await listCoaches());
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin(request);
    return ok(await createCoach(admin.id, await jsonBody(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
