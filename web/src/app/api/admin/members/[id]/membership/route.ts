import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { extendMemberMembership } from "@/lib/api/members";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin(request);
    const { id } = await params;
    const data = await extendMemberMembership(admin.id, id, await jsonBody(request));
    return ok(data, 201);
  } catch (error) {
    return fail(error);
  }
}
