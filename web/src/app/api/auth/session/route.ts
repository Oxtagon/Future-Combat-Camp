import { NextResponse, type NextRequest } from "next/server";
import { toPublicAuthAccount } from "@/lib/auth/accounts";
import {
  getAdminAccountFromRequest,
  getMemberAccountFromRequest,
} from "@/lib/auth/server";

function unauthorized() {
  return NextResponse.json(
    { authenticated: false },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");

  try {
    if (kind !== "member") {
      const admin = await getAdminAccountFromRequest(request);
      if (admin) {
        return NextResponse.json(
          { authenticated: true, account: toPublicAuthAccount(admin) },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      if (kind === "admin") return unauthorized();
    }

    if (kind !== "admin") {
      const member = await getMemberAccountFromRequest(request);
      if (member) {
        return NextResponse.json(
          { authenticated: true, account: toPublicAuthAccount(member) },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
    }
  } catch {
    console.error("Gagal membaca sesi dari database.");
    return NextResponse.json(
      { authenticated: false, error: "Layanan sesi belum tersedia." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return unauthorized();
}
