import type { Hex } from "viem";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { SubmitProofSchema } from "@/lib/api/schemas";
import { submitProof, withIdempotency } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/proof">) {
  return handle(async () => {
    const { id } = await ctx.params;
    limit(req, `proof:${id}`, 10);
    const body = await parseBody(req, SubmitProofSchema);
    const session = getWalletSession(req);
    const actorName = session
      ? `${session.address.slice(0, 6)}…${session.address.slice(-4)}`
      : (body.actor ?? "Worker");

    const r = await withIdempotency(req.headers.get("idempotency-key"), `POST /api/tasks/${id}/proof`, async () => {
      const out = await submitProof(
        id,
        { value: body.value, attestation: body.attestation },
        { role: "worker", name: actorName },
        { txHash: body.txHash as Hex | undefined, chainKey: body.chainKey },
      );
      return { status: 200, body: out };
    });
    return json(r.body, { status: r.status, headers: r.replayed ? { "idempotent-replayed": "true" } : {} });
  });
}
