import "server-only";
import { createPublicClient, decodeEventLog, http, parseAbi, type Address, type Hex } from "viem";
import { base, baseSepolia } from "viem/chains";
import { CHAINS, explorerTxUrl, type SupportedChainKey } from "@/lib/chains";
import { taskIdToBytes32 } from "@/lib/domain/condition";
import { DomainError } from "@/lib/domain/errors";

export const ESCROW_EVENTS_ABI = parseAbi([
  "event TaskCreated(bytes32 indexed id, address indexed payer, address indexed beneficiary, uint256 amount, uint64 deadline, address verifier)",
  "event TaskFunded(bytes32 indexed id, uint256 amount)",
  "event TaskSettled(bytes32 indexed id, address indexed beneficiary, uint256 amount, bytes32 attestationDigest)",
  "event TaskRefunded(bytes32 indexed id, address indexed payer, uint256 amount)",
  "event TaskDisputed(bytes32 indexed id, address indexed by)",
  "event TaskResolved(bytes32 indexed id, bool released)",
]);

export type EscrowEventName =
  | "TaskFunded"
  | "TaskSettled"
  | "TaskRefunded"
  | "TaskDisputed"
  | "TaskResolved";

export function publicClientFor(chainKey: SupportedChainKey) {
  const cfg = CHAINS[chainKey];
  return createPublicClient({
    chain: chainKey === "base" ? base : baseSepolia,
    transport: http(cfg.rpcUrl, { timeout: 15_000 }),
  });
}

export interface VerifiedEscrowTx {
  txHash: Hex;
  chainKey: SupportedChainKey;
  chainId: number;
  chainName: string;
  blockNumber: bigint;
  sender: Address;
  explorerUrl: string;
  resolvedReleased?: boolean;
  attestationDigest?: Hex;
}

/**
 * Verifies that the configured RPC endpoint actually serves the expected EVM chain ID
 * (prevents silent Sepolia/Mainnet RPC misconfiguration).
 */
export async function assertRpcChainId(chainKey: SupportedChainKey): Promise<number> {
  const cfg = CHAINS[chainKey];
  const client = publicClientFor(chainKey);
  const rpcChainId = await client.getChainId();
  if (rpcChainId !== cfg.id) {
    throw new DomainError(
      "bad_request",
      `RPC chain mismatch for ${cfg.name}: expected chain ID ${cfg.id}, but RPC returned ${rpcChainId}.`,
      503,
    );
  }
  return rpcChainId;
}

/**
 * Verifies on-chain via RPC that `txHash` succeeded on `chainKey`, interacted with the
 * configured `ProofPayEscrow` contract, and emitted `expectedEvent` for `taskId`.
 */
export async function verifyEscrowReceipt(params: {
  chainKey: SupportedChainKey;
  txHash: Hex;
  taskId: string;
  expectedEvent: EscrowEventName;
}): Promise<VerifiedEscrowTx> {
  const cfg = CHAINS[params.chainKey];
  if (!cfg.escrowAddress) {
    throw new DomainError(
      "bad_request",
      `ProofPayEscrow contract address is not configured for ${cfg.name}. Set ${params.chainKey === "base" ? "NEXT_PUBLIC_BASE_ESCROW_ADDRESS" : "NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS"}.`,
      503,
    );
  }

  await assertRpcChainId(params.chainKey);
  const client = publicClientFor(params.chainKey);

  let receipt;
  try {
    receipt = await client.getTransactionReceipt({ hash: params.txHash });
  } catch {
    throw new DomainError(
      "bad_request",
      `Transaction ${params.txHash} was not found or is not yet confirmed on ${cfg.name}.`,
      409,
    );
  }

  if (receipt.status !== "success") {
    throw new DomainError("bad_request", `On-chain transaction ${params.txHash} reverted on ${cfg.name}.`, 409);
  }

  const expectedTaskBytes32 = taskIdToBytes32(params.taskId).toLowerCase();
  const escrowAddr = cfg.escrowAddress.toLowerCase();

  let matched = false;
  let resolvedReleased: boolean | undefined;
  let attestationDigest: Hex | undefined;

  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== escrowAddr) continue;
    try {
      const decoded = decodeEventLog({
        abi: ESCROW_EVENTS_ABI,
        data: log.data,
        topics: log.topics,
      });
      if (decoded.eventName !== params.expectedEvent) continue;
      const args = decoded.args as { id?: Hex; released?: boolean; attestationDigest?: Hex };
      if (args.id?.toLowerCase() === expectedTaskBytes32) {
        matched = true;
        if (decoded.eventName === "TaskResolved") {
          resolvedReleased = Boolean(args.released);
        }
        if (decoded.eventName === "TaskSettled" && args.attestationDigest) {
          attestationDigest = args.attestationDigest;
        }
        break;
      }
    } catch {
      continue;
    }
  }

  if (!matched) {
    throw new DomainError(
      "bad_request",
      `Transaction ${params.txHash} did not emit ${params.expectedEvent} for task ${params.taskId} on ${cfg.name}.`,
      400,
    );
  }

  return {
    txHash: params.txHash,
    chainKey: params.chainKey,
    chainId: cfg.id,
    chainName: cfg.name,
    blockNumber: receipt.blockNumber,
    sender: receipt.from,
    explorerUrl: explorerTxUrl(params.chainKey, params.txHash),
    resolvedReleased,
    attestationDigest,
  };
}
