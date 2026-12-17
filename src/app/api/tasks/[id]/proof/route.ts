import type { Hex } from "viem";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { SubmitProofSchema } from "@/lib/api/schemas";
import { DomainError } from "@/lib/domain/errors";
import { getTask } from "@/lib/server/repo";
import { submitProof, withIdempotency } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/proof">) {
  return handle(async () => {
    const { id } = await ctx.params;
    await limit(req, `proof:${id}`, 10);
    const body = await parseBody(req, SubmitProofSchema);
    const existing = await getTask(id);
    const session = getWalletSession(req);
    if (existing?.mode === "live" && !session) {
      throw new DomainError("unauthorized", "Sign in with your wallet to submit a live zkTLS proof.", 401);
    }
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
