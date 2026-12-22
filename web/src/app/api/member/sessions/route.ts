import type { NextRequest } from "next/server";
import { fail, ok, requireMember } from "@/lib/api/http";
import { listMemberSessions } from "@/lib/api/scheduling";

export async function GET(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await listMemberSessions(account.memberId));
  } catch (error) {
    return fail(error);
  }
}
