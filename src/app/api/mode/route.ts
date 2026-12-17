import { liveConfig } from "@/lib/server/primus";
import { handle, json, parseBody } from "@/lib/api/http";
import { ModeSchema } from "@/lib/api/schemas";
import { getMode, setMode } from "@/lib/server/repo";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle(async () => json({ mode: await getMode(), liveConfigured: liveConfig().ready }));
}

export async function POST(req: Request) {
  return handle(async () => {
    const { mode } = await parseBody(req, ModeSchema);
    await setMode(mode);
    return json({ mode, liveConfigured: liveConfig().ready });
  });
}
