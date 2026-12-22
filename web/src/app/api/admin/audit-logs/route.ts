import { NextResponse, type NextRequest } from "next/server";
import { canAccessSuperAdmin } from "@/lib/auth/access";
import { getAdminAccountFromRequest } from "@/lib/auth/server";
import { isNextPrerenderInterruption } from "@/lib/api/errors";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: NextRequest) {
  let account;
  try {
    account = await getAdminAccountFromRequest(request);
  } catch (error) {
    if (isNextPrerenderInterruption(error)) throw error;
    console.error("Gagal memeriksa akun admin dari database.");
    return NextResponse.json(
      { error: "Layanan belum tersedia." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!account) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!canAccessSuperAdmin({ role: account.role })) {
    return NextResponse.json(
      { error: "Akses hanya untuk Super Admin." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json(
      { data: logs },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Gagal membaca audit log.");
    return NextResponse.json(
      { error: "Audit log belum dapat dibaca." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
