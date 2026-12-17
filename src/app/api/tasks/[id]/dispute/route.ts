import type { Hex } from "viem";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, parseBody } from "@/lib/api/http";
import { DisputeSchema } from "@/lib/api/schemas";
import { DomainError } from "@/lib/domain/errors";
import { getTask } from "@/lib/server/repo";
import { disputeTask } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/dispute">) {
  return handle(async () => {
    const { id } = await ctx.params;
    const body = await parseBody(req, DisputeSchema);
    const existing = await getTask(id);
    const session = getWalletSession(req);
    if (existing?.mode === "live" && !session) {
      throw new DomainError("unauthorized", "Sign in with your wallet to open a live dispute.", 401);
    }
    const actor = session
      ? { role: "payer" as const, name: `${session.address.slice(0, 6)}…${session.address.slice(-4)}` }
      : { role: "payer" as const, name: "Northgate Growth" };

    return json({
      task: await disputeTask(id, body.note, actor, {
        txHash: body.txHash as Hex | undefined,
        chainKey: body.chainKey,
      }),
    });
  });
}
