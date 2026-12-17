import crypto from "node:crypto";
import type { SupportedChainKey } from "@/lib/chains";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit } from "@/lib/api/http";
import { DomainError } from "@/lib/domain/errors";
import { syncEscrowEvents } from "@/lib/server/indexer";

export const dynamic = "force-dynamic";

function isAuthorizedCron(req: Request): boolean {
  const expected = process.env.INDEXER_CRON_SECRET?.trim() || process.env.ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

async function runSync(req: Request) {
  return handle(async () => {
    await limit(req, "indexer:sync", 12, 60_000);
    const cronOk = isAuthorizedCron(req);
    const walletSession = getWalletSession(req);
    if (!cronOk && !walletSession) {
      throw new DomainError(
        "unauthorized",
        "Indexer sync requires an authenticated wallet session or a valid INDEXER_CRON_SECRET bearer token.",
        401,
      );
    }

    const sp = new URL(req.url).searchParams;
    const chainParam = sp.get("chain");
    const chainKeys: SupportedChainKey[] | undefined =
      chainParam === "base" || chainParam === "base-sepolia" ? [chainParam] : undefined;
    const fromParam = sp.get("fromBlock");
    const fromBlock = fromParam && /^\d+$/.test(fromParam) ? BigInt(fromParam) : undefined;

    const reports = await syncEscrowEvents({ chainKeys, fromBlock });
    return json({ ok: true, syncedAt: new Date().toISOString(), reports });
  });
}

export async function GET(req: Request) {
  return runSync(req);
}

export async function POST(req: Request) {
  return runSync(req);
}
