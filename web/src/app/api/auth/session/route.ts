import { NextResponse, type NextRequest } from "next/server";
import { toPublicAuthAccount } from "@/lib/auth/accounts";
import { getSessionAccountFromRequest } from "@/lib/auth/server";

function unauthorized() {
  return NextResponse.json(
    { authenticated: false },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");

  try {
    const account = await getSessionAccountFromRequest(request);
    if (!account) return unauthorized();
    if (kind === "admin" && account.kind !== "admin") return unauthorized();
    if (kind === "member" && account.kind !== "member") return unauthorized();

    return NextResponse.json(
      { authenticated: true, account: toPublicAuthAccount(account) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    console.error("Gagal membaca sesi dari database.");
    return NextResponse.json(
      { authenticated: false, error: "Layanan sesi belum tersedia." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
