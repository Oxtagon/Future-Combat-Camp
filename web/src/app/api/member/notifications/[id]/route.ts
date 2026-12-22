import type { NextRequest } from "next/server";
import { fail, ok, requireMember } from "@/lib/api/http";
import { markNotificationRead } from "@/lib/api/requests";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const account = await requireMember(request);
    const { id } = await params;
    return ok(await markNotificationRead(account.memberId, id));
  } catch (error) {
    return fail(error);
  }
}
