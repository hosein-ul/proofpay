import { describe, expect, it } from "vitest";
import { keccak256, toBytes } from "viem";
import { CHAINS, explorerTxUrl, getChainById, validateChainLiveConfig } from "@/lib/chains";
import { attestationDigest, signDigest, SIM_ATTESTOR_ADDRESS } from "@/lib/domain/attestation";
import { PrimusProvider } from "@/lib/domain/primus-provider";
import { attConditionsFor, conditionHashOf, taskAdditionParams, taskOnChainHashes } from "@/lib/domain/condition";
import type { Condition, Task, Worker } from "@/lib/domain/types";

const condition: Condition = {
  sourceId: "demo-campaign",
  sourceName: "Campaign stats",
  url: "https://partner.example/campaigns/cmp_ada/stats",
  method: "GET",
  jsonPath: "$.conversions",
  metric: "conversions",
  op: ">=",
  threshold: 1200,
  disclosure: "threshold",
};
const worker: Worker = {
  id: "w_ada",
  name: "Ada",
  kind: "agent",
  address: "0xE86C0000000000000000000000000000000A2A0C",
  hue: 218,
  bio: "",
  createdAt: new Date().toISOString(),
};
const nowMs = Date.now();
const now = new Date(nowMs).toISOString();
const task: Task = {
  id: "tsk_LIVE",
  title: "Q4 Campaign Conversion Target",
  workerId: worker.id,
  amount: 1_000_000,
  token: "USDC",
  condition,
  deadline: new Date(nowMs + 86_400_000).toISOString(),
  refundPolicy: "auto",
  state: "awaiting_proof",
  payer: "0x1111111111111111111111111111111111111111",
  conditionHash: conditionHashOf(condition),
  createdAt: now,
  updatedAt: now,
  fundedAt: now,
  settledAt: null,
  mode: "live",
  demo: false,
};

async function sdkAttestation(
  tsValue: number,
  overrides: Partial<{
    recipient: string;
    url: string;
    data: string;
    attConditions: string;
    additionParams: string;
    attestorAddr: string;
  }> = {},
) {
  const normalizedSec = tsValue > 1e12 ? Math.floor(tsValue / 1000) : Math.floor(tsValue);
  const base = {
    recipient: overrides.recipient ?? worker.address,
    request: { url: overrides.url ?? condition.url, header: "{}", method: "GET", body: "" },
    responseResolve: [{ keyName: "conversions", parseType: "json", parsePath: "$.conversions" }],
    data: overrides.data ?? JSON.stringify({ conversions: "true" }),
    attConditions: overrides.attConditions ?? attConditionsFor(condition),
    timestamp: normalizedSec,
    additionParams: overrides.additionParams ?? taskAdditionParams(task.id, task.conditionHash),
  };
  const sig = await signDigest(attestationDigest(base));
  return {
    recipient: base.recipient,
    request: base.request,
    reponseResolve: base.responseResolve,
    data: base.data,
    attConditions: base.attConditions,
    timestamp: tsValue,
    additionParams: base.additionParams,
    attestors: [{ attestorAddr: overrides.attestorAddr ?? SIM_ATTESTOR_ADDRESS, url: "https://attestor.primuslabs.xyz" }],
    signatures: [sig],
  };
}

describe("PrimusProvider (real-format fixtures, hash parity, boundaries, replays)", () => {
  const p = new PrimusProvider();

  it("maps a millisecond-timestamp SDK attestation and verifies it when the attestor is trusted", async () => {
    const req = await p.createRequest(task, worker);
    const att = await p.submit(req, task, { attestation: await sdkAttestation(Date.now()) });
    expect(att.simulated).toBe(false);
    expect(att.mode).toBe("live");
    const v = await p.verify(att, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(v.steps.map((s) => [s.id, s.ok])).toEqual(v.steps.map((s) => [s.id, true]));
    expect(v.ok).toBe(true);
  });

  it("accepts a second-precision SDK timestamp as well as millisecond timestamps", async () => {
    const req = await p.createRequest(task, worker);
    const tsSec = Math.floor(Date.now() / 1000);
    const att = await p.submit(req, task, { attestation: await sdkAttestation(tsSec) });
    expect(att.timestamp).toBe(tsSec);
    const v = await p.verify(att, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(v.ok).toBe(true);
  });

  it("matches ProofPayEscrow.sol urlHash, conditionsHash, additionParamsHash, and dataHash byte-for-byte", async () => {
    const req = await p.createRequest(task, worker);
    const raw = await sdkAttestation(Date.now());
    const att = await p.submit(req, task, { attestation: raw });
    const hashes = taskOnChainHashes(task);

    expect(keccak256(toBytes(att.request.url))).toBe(hashes.urlHash);
    expect(keccak256(toBytes(att.attConditions))).toBe(hashes.conditionsHash);
    expect(keccak256(toBytes(att.additionParams))).toBe(hashes.additionParamsHash);
    expect(keccak256(toBytes(att.data))).toBe(hashes.dataHash);
  });

  it("rejects an attestor that is not on the environment list", async () => {
    const att = await p.submit(await p.createRequest(task, worker), task, { attestation: await sdkAttestation(Date.now()) });
    const v = await p.verify(att, task, worker, { consumedDigests: new Set(), registeredAttestors: [] });
    expect(v.ok).toBe(false);
    expect(v.error).toBe("attestor_unknown");
  });

  it("rejects replayed attestations via consumedDigests", async () => {
    const req = await p.createRequest(task, worker);
    const att = await p.submit(req, task, { attestation: await sdkAttestation(Date.now()) });
    const v = await p.verify(att, task, worker, {
      consumedDigests: new Set([att.digest.toLowerCase()]),
      registeredAttestors: [SIM_ATTESTOR_ADDRESS],
    });
    expect(v.ok).toBe(false);
    expect(v.error).toBe("proof_replayed");
  });

  it("rejects attestations with timestamps predating task funding or beyond future clock skew", async () => {
    const req = await p.createRequest(task, worker);
    const tooOld = await p.submit(req, task, { attestation: await sdkAttestation(nowMs - 10 * 60_000) });
    const vOld = await p.verify(tooOld, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(vOld.ok).toBe(false);

    const tooFuture = await p.submit(req, task, { attestation: await sdkAttestation(Date.now() + 10 * 60_000) });
    const vFuture = await p.verify(tooFuture, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(vFuture.ok).toBe(false);
  });

  it("rejects wrong-condition and wrong-recipient proofs", async () => {
    const req = await p.createRequest(task, worker);
    const wrongCond = await p.submit(req, task, {
      attestation: await sdkAttestation(Date.now(), {
        attConditions: '[[{"field":"conversions","op":">=","value":"1"}]]',
      }),
    });
    const vCond = await p.verify(wrongCond, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(vCond.ok).toBe(false);

    const wrongRecip = await p.submit(req, task, {
      attestation: await sdkAttestation(Date.now(), {
        recipient: "0x000000000000000000000000000000000000dEaD",
      }),
    });
    const vRecip = await p.verify(wrongRecip, task, worker, { consumedDigests: new Set(), registeredAttestors: [SIM_ATTESTOR_ADDRESS] });
    expect(vRecip.ok).toBe(false);
  });

  it("refuses a body without an SDK attestation", async () => {
    await expect(p.submit(await p.createRequest(task, worker), task, { value: 5000 })).rejects.toThrow(/Primus SDK/);
  });
});

describe("Chain configuration & explorer mapping", () => {
  it("resolves canonical Base Mainnet (8453) and Base Sepolia (84532) profiles and rejects unknown chain IDs", () => {
    expect(getChainById(8453)?.key).toBe("base");
    expect(getChainById(84532)?.key).toBe("base-sepolia");
    expect(getChainById(1)).toBeNull();
    expect(CHAINS.base.usdcAddress).toBe("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
    expect(CHAINS["base-sepolia"].usdcAddress).toBe("0x036CbD53842c5426634e7929541eC2318f3dCF7e");
  });

  it("generates exact BaseScan explorer URLs for both chains and flags missing escrow contracts", () => {
    expect(explorerTxUrl("base", "0xabc")).toBe("https://basescan.org/tx/0xabc");
    expect(explorerTxUrl("base-sepolia", "0xabc")).toBe("https://sepolia.basescan.org/tx/0xabc");
    const check = validateChainLiveConfig("base");
    if (!CHAINS.base.escrowAddress) {
      expect(check.ok).toBe(false);
      expect(check.missing).toContain("NEXT_PUBLIC_BASE_ESCROW_ADDRESS");
    }
  });
});
