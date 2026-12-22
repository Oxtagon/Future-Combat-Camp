import type { NextRequest } from "next/server";
import { fail, jsonBody, ok, requireAdmin } from "@/lib/api/http";
import { createManualTransaction, listTransactions, parseTransactionFilters } from "@/lib/api/finance";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listTransactions(parseTransactionFilters(request.nextUrl)));
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const data = await createManualTransaction(admin.id, await jsonBody(request));
    return ok(data, 201);
  } catch (error) {
    return fail(error);
  }
}
