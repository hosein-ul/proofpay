import type { Hex } from "viem";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { ResolveSchema } from "@/lib/api/schemas";
import { DomainError } from "@/lib/domain/errors";
import { getTask } from "@/lib/server/repo";
import { resolveTask, withIdempotency } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/resolve">) {
  return handle(async () => {
    const { id } = await ctx.params;
    await limit(req, `resolve:${id}`, 15);
    const body = await parseBody(req, ResolveSchema);
    const existing = await getTask(id);
    const session = getWalletSession(req);
    if (existing?.mode === "live" && !session) {
      throw new DomainError("unauthorized", "Sign in with the arbiter wallet to resolve a live dispute.", 401);
    }
    const actor = session
      ? { role: "arbiter" as const, name: `${session.address.slice(0, 6)}…${session.address.slice(-4)}` }
      : { role: "arbiter" as const, name: "Arbiter" };

    const r = await withIdempotency(req.headers.get("idempotency-key"), `POST /api/tasks/${id}/resolve`, async () => ({
      status: 200,
      body: {
        task: await resolveTask(id, body.outcome, body.note, actor, {
          txHash: body.txHash as Hex | undefined,
          chainKey: body.chainKey,
        }),
      },
    }));
    return json(r.body, { status: r.status, headers: r.replayed ? { "idempotent-replayed": "true" } : {} });
  });
}
