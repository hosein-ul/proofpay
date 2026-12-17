import { z } from "zod";
import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { DomainError } from "@/lib/domain/errors";
import { signAttestationRequest } from "@/lib/server/primus";
import { getTask, getWorker } from "@/lib/server/repo";

export const dynamic = "force-dynamic";

const PrepareSchema = z.object({
  chainKey: z.enum(["base", "base-sepolia"]).optional(),
});

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/proof/prepare">) {
  return handle(async () => {
    const { id } = await ctx.params;
    await limit(req, `prepare:${id}`, 10);
    const body = await parseBody(req, PrepareSchema);
    const session = getWalletSession(req);
    if (!session) {
      throw new DomainError("unauthorized", "Sign in with your wallet before preparing a live Primus attestation request.", 401);
    }
    const task = await getTask(id);
    if (!task) throw new DomainError("not_found", "Task not found", 404);
    if (task.mode !== "live") throw new DomainError("bad_request", "This is a Simulation task. Submit a value to /proof instead.", 400);
    const worker = await getWorker(task.workerId);
    if (!worker) throw new DomainError("not_found", "Worker missing", 404);
    return json(await signAttestationRequest(task, worker, body.chainKey));
  });
}
