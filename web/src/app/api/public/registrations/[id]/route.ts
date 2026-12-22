import { fail, ok } from "@/lib/api/http";
import { getRegistrationStatus } from "@/lib/api/public";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    return ok(await getRegistrationStatus(id));
  } catch (error) {
    return fail(error);
  }
}
