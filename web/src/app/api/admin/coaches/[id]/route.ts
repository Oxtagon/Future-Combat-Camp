import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireSuperAdmin } from "@/lib/api/http";
import { updateCoach } from "@/lib/api/coaches";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireSuperAdmin(request);
    const { id } = await params;
    return ok(await updateCoach(admin.id, id, await jsonBody(request)));
  } catch (error) {
    return fail(error);
  }
}
