import { handle, json, limit } from "@/lib/api/http";
import { issueNonce } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(async () => {
    await limit(req, "auth:nonce", 30);
    return json({ nonce: issueNonce() });
  });
}
