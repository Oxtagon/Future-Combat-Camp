import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireMember } from "@/lib/api/http";
import { createCallout, listMemberCallouts } from "@/lib/api/callouts";

export async function GET(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(await listMemberCallouts(account.memberId));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const account = await requireMember(request);
    return ok(
      await createCallout(account.memberId, await jsonBody(request)),
      201,
    );
  } catch (error) {
    return fail(error);
  }
}
