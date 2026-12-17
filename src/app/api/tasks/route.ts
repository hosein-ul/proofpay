import { getWalletSession } from "@/lib/api/auth";
import { handle, json, limit, parseBody } from "@/lib/api/http";
import { CreateTaskSchema } from "@/lib/api/schemas";
import { DomainError } from "@/lib/domain/errors";
import { TASK_STATES, type TaskState } from "@/lib/domain/types";
import { getMode, listTasks } from "@/lib/server/repo";
import { createTask, withIdempotency } from "@/lib/server/service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(async () => {
    const sp = new URL(req.url).searchParams;
    const states = (sp.get("state")?.split(",") ?? []).filter((s): s is TaskState => (TASK_STATES as readonly string[]).includes(s));
    return json({ tasks: await listTasks({ states: states.length ? states : undefined, workerId: sp.get("worker") ?? undefined }) });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await limit(req, "tasks:create", 30);
    const body = await parseBody(req, CreateTaskSchema);
    const mode = await getMode();
    const session = getWalletSession(req);
    if (mode === "live" && !session) {
      throw new DomainError("unauthorized", "Connect and sign in with your wallet to create live escrows.", 401);
    }
    const actor = session
      ? { role: "payer" as const, name: `${session.address.slice(0, 6)}…${session.address.slice(-4)}` }
      : { role: "payer" as const, name: "Northgate Growth" };
    const r = await withIdempotency(req.headers.get("idempotency-key"), "POST /api/tasks", async () => ({
      status: 201,
      body: { task: await createTask(body, actor) },
    }));
    return json(r.body, { status: r.status, headers: r.replayed ? { "idempotent-replayed": "true" } : {} });
  });
}
