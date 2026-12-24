import type { NextRequest } from "next/server";
import { fail, ok, requireAdmin } from "@/lib/api/http";
import { ApiError } from "@/lib/api/errors";
import { createExpense, listExpenses } from "@/lib/api/finance";

function parseFormBody(form: FormData): Record<string, unknown> {
  const rawAmount = form.get("amount");
  return {
    date: form.get("date"),
    category: form.get("category"),
    description: form.get("description"),
    amount: typeof rawAmount === "string" && rawAmount.trim() !== "" ? Number(rawAmount) : rawAmount,
  };
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return ok(await listExpenses());
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(request);
    const contentType = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown>;
    let proofFile: File | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      body = parseFormBody(form);
      const file = form.get("proof");
      if (file instanceof File) proofFile = file;
    } else {
      let parsed: unknown;
      try {
        parsed = await request.json();
      } catch {
        throw new ApiError(400, "Format JSON tidak valid.");
      }
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        throw new ApiError(400, "Body harus berupa objek JSON.");
      }
      body = parsed as Record<string, unknown>;
    }

    const expense = await createExpense(admin.id, body, proofFile);
    return ok(expense, 201);
  } catch (error) {
    return fail(error);
  }
}
