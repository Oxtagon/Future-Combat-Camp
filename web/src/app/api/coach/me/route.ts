import type { NextRequest } from "next/server";
import { fail, ok, requireCoach } from "@/lib/api/http";
import { getCoachProfile } from "@/lib/api/coaches";

export async function GET(request: NextRequest) {
  try {
    const account = await requireCoach(request);
    return ok(await getCoachProfile(account.coachId));
  } catch (error) {
    return fail(error);
  }
}
