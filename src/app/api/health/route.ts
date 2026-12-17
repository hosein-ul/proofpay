import { json } from "@/lib/api/http";
import { runLiveHealthChecks } from "@/lib/server/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const report = await runLiveHealthChecks();
  return json(report, { status: report.ok ? 200 : 503 });
}
