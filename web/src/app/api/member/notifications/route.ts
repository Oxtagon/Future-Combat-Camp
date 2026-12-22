import type { NextRequest } from "next/server";
import { fail, ok, requireMember } from "@/lib/api/http";
import { listMemberNotifications } from "@/lib/api/requests";

export async function GET(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await listMemberNotifications(account.memberId));
  } catch (error) {
    return fail(error);
  }
}
