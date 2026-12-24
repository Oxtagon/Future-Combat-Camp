import { getAuth } from "@/lib/auth/auth";

async function handle(request: Request): Promise<Response> {
  return getAuth().handler(request);
}

export { handle as GET, handle as POST };
