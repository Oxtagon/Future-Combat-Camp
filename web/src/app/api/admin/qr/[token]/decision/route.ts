import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { decideQr } from "@/lib/api/verification";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const admin = await requireAdmin(request);
    const { token } = await params;
    return ok(await decideQr(token, await jsonBody(request), admin.id));
  } catch (error) {
    return fail(error);
  }
}
