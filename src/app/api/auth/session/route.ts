import { handle, json } from "@/lib/api/http";
import { clearSessionCookieHeader, getWalletSession } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(async () => {
    const session = getWalletSession(req);
    if (!session) return json({ authenticated: false, address: null, chainId: null });
    return json({ authenticated: true, address: session.address, chainId: session.chainId });
  });
}

export async function DELETE() {
  return handle(async () => {
    return json({ authenticated: false }, { headers: { "set-cookie": clearSessionCookieHeader() } });
  });
}
