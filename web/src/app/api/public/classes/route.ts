import { fail, ok } from "@/lib/api/http";
import { listActiveClasses } from "@/lib/api/public";

export async function GET() {
  try {
    return ok(await listActiveClasses());
  } catch (error) {
    return fail(error);
  }
}
