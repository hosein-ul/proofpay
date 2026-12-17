import "server-only";
import { sql } from "drizzle-orm";
import { createPublicClient, http } from "viem";
import { base, baseSepolia } from "viem/chains";
import { CHAINS, DEFAULT_CHAIN_KEY, explorerAddressUrl, SUPPORTED_CHAIN_KEYS, type SupportedChainKey } from "@/lib/chains";
import { schema } from "@/lib/db/client";
import { liveConfig } from "./primus";
import { getMode, ready } from "./repo";

export interface ChainHealth {
  chainKey: SupportedChainKey;
  chainId: number;
  name: string;
  rpcReachable: boolean;
  rpcChainIdMatches: boolean;
  latestBlock: string | null;
  rpcLatencyMs: number;
  rpcError: string | null;
  escrowAddress: string | null;
  escrowExplorerUrl: string | null;
  usdcExplorerUrl: string;
  contractDeployed: boolean | null;
  indexedBlock: string | null;
  indexedAt: string | null;
}

export interface LiveHealthReport {
  ok: boolean;
  checkedAt: string;
  defaultChain: SupportedChainKey;
  activeMode: "live" | "simulation";
  database: {
    ok: boolean;
    engine: "postgres" | "pglite";
    latencyMs: number;
    error: string | null;
  };
  primus: {
    ready: boolean;
    attestorCount: number;
    missingVars: string[];
    invalidAttestorCount: number;
  };
  chains: ChainHealth[];
}

async function checkChain(
  chainKey: SupportedChainKey,
  checkpointMap: Map<number, { lastBlock: number; updatedAt: string }>,
): Promise<ChainHealth> {
  const cfg = CHAINS[chainKey];
  const cp = checkpointMap.get(cfg.id);
  const started = Date.now();
  const client = createPublicClient({
    chain: chainKey === "base" ? base : baseSepolia,
    transport: http(cfg.rpcUrl, { timeout: 5_000, retryCount: 0 }),
  });

  let rpcReachable = false;
  let rpcChainIdMatches = false;
  let latestBlock: string | null = null;
  let rpcError: string | null = null;
  let contractDeployed: boolean | null = null;

  try {
    const [rpcChainId, blockNumber] = await Promise.all([client.getChainId(), client.getBlockNumber()]);
    rpcReachable = true;
    rpcChainIdMatches = rpcChainId === cfg.id;
    latestBlock = blockNumber.toString();
    if (!rpcChainIdMatches) {
      rpcError = `RPC returned chain ID ${rpcChainId} instead of ${cfg.id}`;
    } else if (cfg.escrowAddress) {
      const code = await client.getCode({ address: cfg.escrowAddress });
      contractDeployed = Boolean(code && code !== "0x");
    }
  } catch (err) {
    rpcError = err instanceof Error ? err.message.slice(0, 140) : "RPC request failed";
  }

  return {
    chainKey,
    chainId: cfg.id,
    name: cfg.name,
    rpcReachable,
    rpcChainIdMatches,
    latestBlock,
    rpcLatencyMs: Date.now() - started,
    rpcError,
    escrowAddress: cfg.escrowAddress || null,
    escrowExplorerUrl: cfg.escrowAddress ? explorerAddressUrl(chainKey, cfg.escrowAddress) : null,
    usdcExplorerUrl: explorerAddressUrl(chainKey, cfg.usdcAddress),
    contractDeployed,
    indexedBlock: cp ? String(cp.lastBlock) : null,
    indexedAt: cp?.updatedAt ?? null,
  };
}

export async function runLiveHealthChecks(): Promise<LiveHealthReport> {
  const dbStart = Date.now();
  let dbOk = false;
  let dbError: string | null = null;
  let activeMode: "live" | "simulation" = "live";
  const checkpointMap = new Map<number, { lastBlock: number; updatedAt: string }>();

  try {
    const db = await ready();
    await db.execute(sql`SELECT 1`);
    activeMode = await getMode();
    const cps = await db.select().from(schema.indexerCheckpoints);
    for (const cp of cps) {
      checkpointMap.set(cp.chainId, { lastBlock: cp.lastBlock, updatedAt: cp.updatedAt });
    }
    dbOk = true;
  } catch (err) {
    dbError = err instanceof Error ? err.message.slice(0, 140) : "Database unreachable";
  }
  const dbLatencyMs = Date.now() - dbStart;

  const primus = liveConfig();
  const chains = await Promise.all(SUPPORTED_CHAIN_KEYS.map((k) => checkChain(k, checkpointMap)));

  return {
    ok: dbOk,
    checkedAt: new Date().toISOString(),
    defaultChain: DEFAULT_CHAIN_KEY,
    activeMode,
    database: {
      ok: dbOk,
      engine: process.env.DATABASE_URL ? "postgres" : "pglite",
      latencyMs: dbLatencyMs,
      error: dbError,
    },
    primus: {
      ready: primus.ready,
      attestorCount: primus.attestors.length,
      missingVars: primus.missingPrimusVars,
      invalidAttestorCount: primus.invalidAttestors.length,
    },
    chains,
  };
}
