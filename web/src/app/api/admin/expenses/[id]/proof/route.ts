import type { NextRequest } from "next/server";
import { fail, requireAdmin } from "@/lib/api/http";
import { getProofFile } from "@/lib/api/finance";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const expense = await prisma.expense.findUnique({ where: { id } });
    if (!expense || !expense.proof) {
      return new Response("Bukti tidak ditemukan.", { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const { bytes, mime } = await getProofFile(expense.proof);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="bukti-${id}${getExt(expense.proof)}"`,
      },
    });
  } catch (error) {
    return fail(error);
  }
}

function getExt(filename: string) {
  const dot = filename.lastIndexOf(".");
  return dot < 0 ? "" : filename.slice(dot);
}
