import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { ExpireSchema } from "@/lib/api/schemas";
import { DomainError } from "@/lib/domain/errors";
import { getTask } from "@/lib/server/repo";
import { expireTask } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: RouteContext<"/api/tasks/[id]/expire">) {
  return handle(async () => {
    const { id } = await ctx.params;
    await limit(req, `expire:${id}`, 15);
    const body = await parseBody(req, ExpireSchema);
    const existing = await getTask(id);
    const session = getWalletSession(req);
    if (existing?.mode === "live" && !session) {
      throw new DomainError("unauthorized", "Sign in with your wallet to mark a live task expired.", 401);
    }
    return json({ task: await expireTask(id, { force: body.force }) });
  });
}
