import "server-only";
import crypto from "node:crypto";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { decodeEventLog, type Hex } from "viem";
import { CHAINS, SUPPORTED_CHAIN_KEYS, type SupportedChainKey } from "@/lib/chains";
import { type Db, schema } from "@/lib/db/client";
import { taskIdToBytes32 } from "@/lib/domain/condition";
import { assertRpcChainId, ESCROW_EVENTS_ABI, publicClientFor, type EscrowEventName } from "./onchain";
import { ready } from "./repo";

const WRITE_LOCK = 746101;
const CHUNK_SIZE = BigInt(2000);
const REORG_LOOKBACK = BigInt(64);
const DEFAULT_CONFIRMATIONS = BigInt(Math.max(0, Number(process.env.INDEXER_CONFIRMATIONS ?? 2)));
const INDEXED_EVENTS = new Set<EscrowEventName>([
  "TaskFunded",
  "TaskSettled",
  "TaskRefunded",
  "TaskDisputed",
  "TaskResolved",
]);

export interface ChainSyncReport {
  chainKey: SupportedChainKey;
  chainId: number;
  skipped?: string;
  fromBlock: string;
  toBlock: string;
  logsScanned: number;
  eventsApplied: number;
  duplicatesSkipped: number;
  reorgDetected: boolean;
  ledgerReconciled: boolean;
}

const iso = (ms = Date.now()) => new Date(ms).toISOString();
const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function reconcileLiveLedger(tx: Tx): Promise<boolean> {
  const rows = await tx
    .select({
      id: schema.ledger.id,
      kind: schema.ledger.kind,
      amount: schema.ledger.amount,
      balanceAfter: schema.ledger.balanceAfter,
    })
    .from(schema.ledger)
    .innerJoin(schema.tasks, eq(schema.ledger.taskId, schema.tasks.id))
    .where(and(eq(schema.tasks.mode, "live"), eq(schema.tasks.demo, false)))
    .orderBy(asc(schema.ledger.at), asc(schema.ledger.id));

  let running = 0;
  let repaired = false;
  for (const row of rows) {
    running += row.kind === "escrow_in" ? row.amount : row.kind === "fee" ? 0 : -row.amount;
    if (running !== row.balanceAfter) {
      await tx.update(schema.ledger).set({ balanceAfter: running }).where(eq(schema.ledger.id, row.id));
      repaired = true;
    }
  }
  return repaired;
}

async function hasLedgerEntryForTx(tx: Tx, taskId: string, kind: string, txHash: string): Promise<boolean> {
  const [hit] = await tx
    .select({ id: schema.ledger.id })
    .from(schema.ledger)
    .where(and(eq(schema.ledger.taskId, taskId), eq(schema.ledger.kind, kind), eq(schema.ledger.txHash, txHash)))
    .limit(1);
  return Boolean(hit);
}

async function hasEventForTx(tx: Tx, taskId: string, type: string, txHash: string): Promise<boolean> {
  const [hit] = await tx
    .select({ id: schema.events.id })
    .from(schema.events)
    .where(and(eq(schema.events.taskId, taskId), eq(schema.events.type, type), eq(schema.events.txHash, txHash)))
    .limit(1);
  return Boolean(hit);
}

async function applyDecodedEvent(
  tx: Tx,
  params: {
    chainKey: SupportedChainKey;
    chainName: string;
    blockNumber: bigint;
    txHash: Hex;
    eventName: EscrowEventName;
    args: { id?: Hex; released?: boolean; attestationDigest?: Hex };
    taskId: string;
    atIso: string;
  },
): Promise<boolean> {
  const [task] = await tx
    .select()
    .from(schema.tasks)
    .where(and(eq(schema.tasks.id, params.taskId), eq(schema.tasks.mode, "live"), eq(schema.tasks.demo, false)))
    .limit(1);
  if (!task) return false;

  const [worker] = await tx.select().from(schema.workers).where(eq(schema.workers.id, task.workerId)).limit(1);
  const blockNote = `Indexed from ${params.chainName} (block #${params.blockNumber.toString()})`;
  let changed = false;

  if (params.eventName === "TaskFunded") {
    if (task.state === "draft") {
      await tx
        .update(schema.tasks)
        .set({ state: "awaiting_proof", fundedAt: task.fundedAt ?? params.atIso, updatedAt: iso() })
        .where(eq(schema.tasks.id, task.id));
      changed = true;
    }
    if (!(await hasLedgerEntryForTx(tx, task.id, "escrow_in", params.txHash))) {
      await tx.insert(schema.ledger).values({
        id: uid("le"),
        taskId: task.id,
        kind: "escrow_in",
        debit: `${task.payer} wallet`,
        credit: "Escrow",
        amount: task.amount,
        balanceAfter: 0,
        at: params.atIso,
        txHash: params.txHash,
      });
      changed = true;
    }
    if (!(await hasEventForTx(tx, task.id, "funded", params.txHash))) {
      await tx.insert(schema.events).values({
        id: uid("ev"),
        taskId: task.id,
        type: "funded",
        fromState: "draft",
        toState: "funded",
        actorRole: "system",
        actorName: "Base Indexer",
        at: params.atIso,
        txHash: params.txHash,
        note: blockNote,
      });
      changed = true;
    }
    return changed;
  }

  if (params.eventName === "TaskSettled") {
    if (task.state !== "settled") {
      await tx
        .update(schema.tasks)
        .set({ state: "settled", settledAt: task.settledAt ?? params.atIso, updatedAt: iso() })
        .where(eq(schema.tasks.id, task.id));
      changed = true;
    }
    if (params.args.attestationDigest) {
      await tx
        .insert(schema.consumedProofs)
        .values({ digest: params.args.attestationDigest.toLowerCase(), taskId: task.id, at: params.atIso })
        .onConflictDoNothing();
    }
    if (!(await hasLedgerEntryForTx(tx, task.id, "release", params.txHash))) {
      await tx.insert(schema.ledger).values({
        id: uid("le"),
        taskId: task.id,
        kind: "release",
        debit: "Escrow",
        credit: worker?.name ?? "Worker",
        amount: task.amount,
        balanceAfter: 0,
        at: params.atIso,
        txHash: params.txHash,
      });
      changed = true;
    }
    if (!(await hasEventForTx(tx, task.id, "settled", params.txHash))) {
      await tx.insert(schema.events).values({
        id: uid("ev"),
        taskId: task.id,
        type: "settled",
        fromState: task.state,
        toState: "settled",
        actorRole: "system",
        actorName: "Base Indexer",
        at: params.atIso,
        txHash: params.txHash,
        note: `Released to ${worker?.name ?? "Worker"}. ${blockNote}`,
      });
      changed = true;
    }
    return changed;
  }

  if (params.eventName === "TaskRefunded") {
    if (task.state !== "refunded") {
      await tx.update(schema.tasks).set({ state: "refunded", updatedAt: iso() }).where(eq(schema.tasks.id, task.id));
      changed = true;
    }
    if (!(await hasLedgerEntryForTx(tx, task.id, "refund", params.txHash))) {
      await tx.insert(schema.ledger).values({
        id: uid("le"),
        taskId: task.id,
        kind: "refund",
        debit: "Escrow",
        credit: `${task.payer} wallet`,
        amount: task.amount,
        balanceAfter: 0,
        at: params.atIso,
        txHash: params.txHash,
      });
      changed = true;
    }
    if (!(await hasEventForTx(tx, task.id, "refunded", params.txHash))) {
      await tx.insert(schema.events).values({
        id: uid("ev"),
        taskId: task.id,
        type: "refunded",
        fromState: task.state,
        toState: "refunded",
        actorRole: "system",
        actorName: "Base Indexer",
        at: params.atIso,
        txHash: params.txHash,
        note: `Escrow returned to payer. ${blockNote}`,
      });
      changed = true;
    }
    return changed;
  }

  if (params.eventName === "TaskDisputed") {
    if (!["settled", "refunded", "resolved", "disputed"].includes(task.state)) {
      await tx.update(schema.tasks).set({ state: "disputed", updatedAt: iso() }).where(eq(schema.tasks.id, task.id));
      changed = true;
    }
    if (!(await hasEventForTx(tx, task.id, "disputed", params.txHash))) {
      await tx.insert(schema.events).values({
        id: uid("ev"),
        taskId: task.id,
        type: "disputed",
        fromState: task.state,
        toState: "disputed",
        actorRole: "system",
        actorName: "Base Indexer",
        at: params.atIso,
        txHash: params.txHash,
        note: blockNote,
      });
      changed = true;
    }
    return changed;
  }

  if (params.eventName === "TaskResolved") {
    const released = Boolean(params.args.released);
    if (task.state !== "resolved") {
      await tx.update(schema.tasks).set({ state: "resolved", updatedAt: iso() }).where(eq(schema.tasks.id, task.id));
      changed = true;
    }
    const kind = released ? "release" : "refund";
    if (!(await hasLedgerEntryForTx(tx, task.id, kind, params.txHash))) {
      await tx.insert(schema.ledger).values({
        id: uid("le"),
        taskId: task.id,
        kind,
        debit: "Escrow",
        credit: released ? (worker?.name ?? "Worker") : `${task.payer} wallet`,
        amount: task.amount,
        balanceAfter: 0,
        at: params.atIso,
        txHash: params.txHash,
      });
      changed = true;
    }
    if (!(await hasEventForTx(tx, task.id, "resolved", params.txHash))) {
      await tx.insert(schema.events).values({
        id: uid("ev"),
        taskId: task.id,
        type: "resolved",
        fromState: "disputed",
        toState: "resolved",
        actorRole: "arbiter",
        actorName: "Base Indexer",
        at: params.atIso,
        txHash: params.txHash,
        note: `${released ? "Released to worker" : "Refunded to payer"}. ${blockNote}`,
      });
      changed = true;
    }
    return changed;
  }

  return false;
}

export async function syncEscrowEvents(opts: {
  chainKeys?: SupportedChainKey[];
  fromBlock?: bigint;
  confirmations?: bigint;
} = {}): Promise<ChainSyncReport[]> {
  const db = await ready();
  const chains = opts.chainKeys?.length ? opts.chainKeys : SUPPORTED_CHAIN_KEYS;
  const confirmations = opts.confirmations ?? DEFAULT_CONFIRMATIONS;
  const reports: ChainSyncReport[] = [];

  const liveTasks = await db
    .select({ id: schema.tasks.id })
    .from(schema.tasks)
    .where(and(eq(schema.tasks.mode, "live"), eq(schema.tasks.demo, false)));
  const hashToTaskId = new Map<string, string>();
  for (const t of liveTasks) {
    hashToTaskId.set(taskIdToBytes32(t.id).toLowerCase(), t.id);
  }

  for (const chainKey of chains) {
    const cfg = CHAINS[chainKey];
    if (!cfg.escrowAddress) {
      reports.push({
        chainKey,
        chainId: cfg.id,
        skipped: `No escrow contract address configured for ${cfg.name}.`,
        fromBlock: "0",
        toBlock: "0",
        logsScanned: 0,
        eventsApplied: 0,
        duplicatesSkipped: 0,
        reorgDetected: false,
        ledgerReconciled: false,
      });
      continue;
    }

    await assertRpcChainId(chainKey);
    const client = publicClientFor(chainKey);
    const latestBlock = await client.getBlockNumber();
    const safeHead = latestBlock > confirmations ? latestBlock - confirmations : BigInt(0);

    const [checkpoint] = await db
      .select()
      .from(schema.indexerCheckpoints)
      .where(eq(schema.indexerCheckpoints.chainId, cfg.id))
      .limit(1);

    let reorgDetected = false;
    let startBlock: bigint;

    if (opts.fromBlock !== undefined) {
      startBlock = opts.fromBlock;
    } else if (checkpoint) {
      const cpBlock = BigInt(checkpoint.lastBlock);
      if (checkpoint.lastBlockHash && cpBlock <= safeHead) {
        try {
          const onChainBlock = await client.getBlock({ blockNumber: cpBlock });
          if (onChainBlock.hash && onChainBlock.hash.toLowerCase() !== checkpoint.lastBlockHash.toLowerCase()) {
            reorgDetected = true;
            startBlock = cpBlock > REORG_LOOKBACK ? cpBlock - REORG_LOOKBACK : BigInt(0);
            await db
              .delete(schema.indexedLogs)
              .where(and(eq(schema.indexedLogs.chainId, cfg.id), gte(schema.indexedLogs.blockNumber, Number(startBlock))));
          } else {
            startBlock = cpBlock + BigInt(1);
          }
        } catch {
          startBlock = cpBlock + BigInt(1);
        }
      } else {
        startBlock = cpBlock + BigInt(1);
      }
    } else {
      startBlock = safeHead > BigInt(5000) ? safeHead - BigInt(5000) : BigInt(0);
    }

    if (startBlock > safeHead) {
      reports.push({
        chainKey,
        chainId: cfg.id,
        fromBlock: startBlock.toString(),
        toBlock: safeHead.toString(),
        logsScanned: 0,
        eventsApplied: 0,
        duplicatesSkipped: 0,
        reorgDetected,
        ledgerReconciled: false,
      });
      continue;
    }

    let logsScanned = 0;
    let eventsApplied = 0;
    let duplicatesSkipped = 0;
    let ledgerReconciled = false;

    for (let cursor = startBlock; cursor <= safeHead; cursor += CHUNK_SIZE) {
      const end = cursor + CHUNK_SIZE - BigInt(1) > safeHead ? safeHead : cursor + CHUNK_SIZE - BigInt(1);
      const rawLogs = await client.getLogs({
        address: cfg.escrowAddress,
        fromBlock: cursor,
        toBlock: end,
      });

      logsScanned += rawLogs.length;

      for (const log of rawLogs) {
        if (!log.transactionHash || log.logIndex === null || log.blockNumber === null || !log.blockHash) continue;
        let decoded: ReturnType<typeof decodeEventLog>;
        try {
          decoded = decodeEventLog({
            abi: ESCROW_EVENTS_ABI,
            data: log.data,
            topics: log.topics,
          });
        } catch {
          continue;
        }

        if (!INDEXED_EVENTS.has(decoded.eventName as EscrowEventName)) continue;
        const eventName = decoded.eventName as EscrowEventName;
        const args = decoded.args as { id?: Hex; released?: boolean; attestationDigest?: Hex };
        const taskIdHash = args.id?.toLowerCase();
        if (!taskIdHash) continue;

        const logKey = `${cfg.id}:${log.transactionHash.toLowerCase()}:${log.logIndex}`;
        const [existingLog] = await db
          .select()
          .from(schema.indexedLogs)
          .where(eq(schema.indexedLogs.id, logKey))
          .limit(1);

        if (existingLog && existingLog.applied && existingLog.blockHash.toLowerCase() === log.blockHash.toLowerCase()) {
          duplicatesSkipped++;
          continue;
        }

        const matchedTaskId = hashToTaskId.get(taskIdHash) ?? null;
        let blockIso = iso();
        try {
          const blk = await client.getBlock({ blockNumber: log.blockNumber });
          if (blk.timestamp) blockIso = iso(Number(blk.timestamp) * 1000);
        } catch {}

        await db.transaction(async (tx) => {
          await tx.execute(sql`SELECT pg_advisory_xact_lock(${WRITE_LOCK})`);
          let applied = false;
          if (matchedTaskId) {
            applied = await applyDecodedEvent(tx, {
              chainKey,
              chainName: cfg.name,
              blockNumber: log.blockNumber!,
              txHash: log.transactionHash!,
              eventName,
              args,
              taskId: matchedTaskId,
              atIso: blockIso,
            });
            if (applied) {
              eventsApplied++;
              const repaired = await reconcileLiveLedger(tx);
              if (repaired) ledgerReconciled = true;
            }
          }

          await tx
            .insert(schema.indexedLogs)
            .values({
              id: logKey,
              chainId: cfg.id,
              blockNumber: Number(log.blockNumber),
              blockHash: log.blockHash!,
              txHash: log.transactionHash!,
              logIndex: log.logIndex!,
              eventName,
              taskIdHash,
              taskId: matchedTaskId,
              applied: Boolean(matchedTaskId),
              at: blockIso,
            })
            .onConflictDoUpdate({
              target: schema.indexedLogs.id,
              set: {
                blockHash: log.blockHash!,
                taskId: matchedTaskId,
                applied: Boolean(matchedTaskId),
              },
            });
        });
      }
    }

    let headHash: string | null = null;
    try {
      const headBlock = await client.getBlock({ blockNumber: safeHead });
      headHash = headBlock.hash ?? null;
    } catch {}

    await db
      .insert(schema.indexerCheckpoints)
      .values({
        chainId: cfg.id,
        chainKey,
        lastBlock: Number(safeHead),
        lastBlockHash: headHash,
        updatedAt: iso(),
      })
      .onConflictDoUpdate({
        target: schema.indexerCheckpoints.chainId,
        set: {
          lastBlock: Number(safeHead),
          lastBlockHash: headHash,
          updatedAt: iso(),
        },
      });

    reports.push({
      chainKey,
      chainId: cfg.id,
      fromBlock: startBlock.toString(),
      toBlock: safeHead.toString(),
      logsScanned,
      eventsApplied,
      duplicatesSkipped,
      reorgDetected,
      ledgerReconciled,
    });
  }

  return reports;
}
