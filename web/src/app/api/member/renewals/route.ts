import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireMember } from "@/lib/api/http";
import { createRenewal, listMemberRenewals } from "@/lib/api/requests";

export async function GET(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await listMemberRenewals(account.memberId));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await createRenewal(account.memberId, await jsonBody(request)), 201);
  } catch (error) {
    return fail(error);
  }
}
