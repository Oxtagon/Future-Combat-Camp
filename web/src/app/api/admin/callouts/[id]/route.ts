import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { decideCallout } from "@/lib/api/callouts";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin(request);
    const { id } = await params;
    return ok(await decideCallout(admin.id, id, await jsonBody(request)));
  } catch (error) {
    return fail(error);
  }
}
