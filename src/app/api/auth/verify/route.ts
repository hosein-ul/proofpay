import { z } from "zod";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { sessionSetCookieHeader, verifyWalletLogin } from "@/lib/api/auth";
import type { Address, Hex } from "viem";

export const dynamic = "force-dynamic";

const VerifySchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM address."),
  signature: z.string().regex(/^0x[a-fA-F0-9]{130,}$/, "Invalid signature."),
  nonce: z.string().min(16).max(128),
  chainId: z.number().int().refine((n) => n === 8453 || n === 84532, "Unsupported chain ID."),
});

export async function POST(req: Request) {
  return handle(async () => {
    await limit(req, "auth:verify", 20);
    const body = await parseBody(req, VerifySchema);
    const { session, cookieValue } = await verifyWalletLogin({
      address: body.address as Address,
      signature: body.signature as Hex,
      nonce: body.nonce,
      chainId: body.chainId,
    });
    return json(
      { authenticated: true, address: session.address, chainId: session.chainId },
      { headers: { "set-cookie": sessionSetCookieHeader(cookieValue) } },
    );
  });
}
