import { NextResponse, type NextRequest } from "next/server";
import { accountAuditSnapshot, tryRecordAuditLog } from "@/lib/auth/audit";
import { getAuth } from "@/lib/auth/auth";
import {
  copyAuthCookies,
  getSessionAccountFromRequest,
} from "@/lib/auth/server";

export async function POST(request: NextRequest) {
  try {
    const account = await getSessionAccountFromRequest(request);
    if (account?.kind === "member") {
      await tryRecordAuditLog({
        actorType: "MEMBER",
        actorId: account.id,
        activity: "MEMBER_LOGOUT",
        object: `User:${account.id}`,
        after: accountAuditSnapshot(account),
      });
    }

    const authResponse = await getAuth().api.signOut({
      headers: request.headers,
      asResponse: true,
    });
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    copyAuthCookies(authResponse, response);
    return response;
  } catch {
    console.error("Logout Member gagal.");
    return NextResponse.json(
      { error: "Logout belum dapat diproses." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
