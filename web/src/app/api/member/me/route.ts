import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireMember } from "@/lib/api/http";
import { getMemberProfile, updateMemberProfile } from "@/lib/api/members";

export async function GET(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await getMemberProfile(account.memberId));
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await updateMemberProfile(account.memberId, await jsonBody(request)));
  } catch (error) {
    return fail(error);
  }
}
