import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { adjustMemberTrainingSessions } from "@/lib/api/members";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin(request);
    const { id } = await params;
    const data = await adjustMemberTrainingSessions(admin.id, id, await jsonBody(request));
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}
