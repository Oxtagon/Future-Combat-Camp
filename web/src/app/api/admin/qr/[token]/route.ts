import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { lookupQr } from "@/lib/api/verification";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    await requireAdmin(request);
    const { token } = await params;
    return ok(await lookupQr(token));
  } catch (error) {
    return fail(error);
  }
}
