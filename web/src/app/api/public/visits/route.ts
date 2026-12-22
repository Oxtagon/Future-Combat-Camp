import type { NextRequest } from "next/server";
import { fail, jsonBody, ok } from "@/lib/api/http";
import { createVisitAndQr } from "@/lib/api/public";

export async function POST(request: NextRequest) {
  try {
    const data = await createVisitAndQr(await jsonBody(request));
    return ok(data, 201);
  } catch (error) {
    return fail(error);
  }
}
