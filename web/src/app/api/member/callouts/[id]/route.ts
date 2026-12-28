import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireMember } from "@/lib/api/http";
import { respondToCallout } from "@/lib/api/callouts";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const account = await requireMember(request);
    const { id } = await params;
    return ok(
      await respondToCallout(account.memberId, id, await jsonBody(request)),
    );
  } catch (error) {
    return fail(error);
  }
}
