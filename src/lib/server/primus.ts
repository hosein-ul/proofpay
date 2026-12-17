import "server-only";
import { keccak256, toBytes } from "viem";
import { DEFAULT_CHAIN_KEY, validateChainLiveConfig, type SupportedChainKey } from "@/lib/chains";
import { DomainError } from "@/lib/domain/errors";
import { attConditionsFor, taskAdditionParams } from "@/lib/domain/condition";
import type { Task, Worker } from "@/lib/domain/types";

const ETH_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

export interface LiveConfigStatus {
  appId?: string;
  appSecret?: string;
  templateId?: string;
  attestors: string[];
  invalidAttestors: string[];
  missingPrimusVars: string[];
  ready: boolean;
}

export function liveConfig(): LiveConfigStatus {
  const appId = process.env.PRIMUS_APP_ID?.trim() || undefined;
  const appSecret = process.env.PRIMUS_APP_SECRET?.trim() || undefined;
  const templateId = process.env.PRIMUS_TEMPLATE_ID?.trim() || undefined;
  const rawAttestors = (process.env.PRIMUS_ATTESTORS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const attestors = rawAttestors.filter((a) => ETH_ADDR_RE.test(a));
  const invalidAttestors = rawAttestors.filter((a) => !ETH_ADDR_RE.test(a));

  const missingPrimusVars: string[] = [];
  if (!appId) missingPrimusVars.push("PRIMUS_APP_ID");
  if (!appSecret) missingPrimusVars.push("PRIMUS_APP_SECRET");
  if (!templateId) missingPrimusVars.push("PRIMUS_TEMPLATE_ID");
  if (attestors.length === 0) missingPrimusVars.push("PRIMUS_ATTESTORS");

  return {
    appId,
    appSecret,
    templateId,
    attestors,
    invalidAttestors,
    missingPrimusVars,
    ready: missingPrimusVars.length === 0 && invalidAttestors.length === 0,
  };
}

/**
 * Validates every server and chain variable required for Live mode.
 * Never includes secret values in diagnostics or error messages.
 */
export function validateLiveEnvironment(chainKey: SupportedChainKey = DEFAULT_CHAIN_KEY): {
  ok: boolean;
  chainKey: SupportedChainKey;
  missing: string[];
  invalidAttestors: string[];
} {
  const primus = liveConfig();
  const chain = validateChainLiveConfig(chainKey);
  const missing = [...primus.missingPrimusVars, ...chain.missing];
  return {
    ok: missing.length === 0 && primus.invalidAttestors.length === 0,
    chainKey,
    missing,
    invalidAttestors: primus.invalidAttestors,
  };
}

/**
 * Fails loudly whenever Live mode is requested without full Primus, RPC, and escrow contract configuration.
 */
export function assertLiveEnvironment(chainKey: SupportedChainKey = DEFAULT_CHAIN_KEY): LiveConfigStatus {
  const primus = liveConfig();
  const check = validateLiveEnvironment(chainKey);
  if (!check.ok) {
    const parts: string[] = [];
    if (check.missing.length > 0) {
      parts.push(`Missing required Live environment variables: ${check.missing.join(", ")}`);
    }
    if (check.invalidAttestors.length > 0) {
      parts.push(`Invalid 0x addresses in PRIMUS_ATTESTORS (${check.invalidAttestors.length} invalid)`);
    }
    console.warn(
      JSON.stringify({
        level: "warn",
        event: "primus.config_incomplete",
        chainKey,
        missing: check.missing,
        invalidAttestorCount: check.invalidAttestors.length,
      }),
    );
    throw new DomainError(
      "bad_request",
      `${parts.join(". ")}. Configure these variables in your environment (see .env.example) or switch to the Simulation sandbox.`,
      503,
    );
  }
  return primus;
}

/**
 * Builds the request the worker's browser hands to the Primus extension, and signs it with the app secret.
 * The secret stays strictly on the server; only safe diagnostic metadata is logged.
 */
export async function signAttestationRequest(
  task: Task,
  worker: Worker,
  chainKey: SupportedChainKey = DEFAULT_CHAIN_KEY,
): Promise<{ attRequest: string; templateId: string; appId: string }> {
  const cfg = assertLiveEnvironment(chainKey);
  const conditionsJson = attConditionsFor(task.condition);
  const additionParams = taskAdditionParams(task.id, task.conditionHash);

  const { PrimusZKTLS } = await import("@primuslabs/zktls-js-sdk");
  const zk = new PrimusZKTLS();
  await zk.init(cfg.appId!, cfg.appSecret!);
  const req = zk.generateRequestParams(cfg.templateId!, worker.address, {
    attConditions: JSON.parse(conditionsJson),
    additionParams,
  });
  const attRequest = await zk.sign(req.toJsonString());

  // Log only safe non-secret diagnostic metadata (never log appSecret, attRequest signature, or credentials).
  console.info(
    JSON.stringify({
      level: "info",
      event: "primus.request_signed",
      chainKey,
      taskId: task.id,
      templateId: cfg.templateId,
      workerPrefix: `${worker.address.slice(0, 6)}…${worker.address.slice(-4)}`,
      conditionsHash: keccak256(toBytes(conditionsJson)),
      additionParamsHash: keccak256(toBytes(additionParams)),
    }),
  );

  return { attRequest, templateId: cfg.templateId!, appId: cfg.appId! };
}
