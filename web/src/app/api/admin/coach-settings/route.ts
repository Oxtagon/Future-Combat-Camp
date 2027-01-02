import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireSuperAdmin } from "@/lib/api/http";
import { getCoachSettings, updateCoachSettings } from "@/lib/api/coaches";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    return ok(await getCoachSettings());
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin(request);
    return ok(await updateCoachSettings(admin.id, await jsonBody(request)));
  } catch (error) {
    return fail(error);
  }
}
