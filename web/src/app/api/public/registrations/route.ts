import type { NextRequest } from "next/server";
import { fail, jsonBody, ok } from "@/lib/api/http";
import { registerMember } from "@/lib/api/public";

export async function POST(request: NextRequest) {
  try {
    const data = await registerMember(await jsonBody(request));
    return ok(data, 201);
  } catch (error) {
    return fail(error);
  }
}
