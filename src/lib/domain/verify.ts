import { encodePacked, keccak256, recoverAddress, type Hex } from "viem";
import { conditionHashFromParts, taskAdditionParams } from "./condition";
import { attestationDigest } from "./digest";
import { SIM_ATTESTOR_ADDRESS } from "./attestation";
import type { Attestation, ProofErrorCode, Task, VerificationResult, VerifyStep, Worker } from "./types";

export interface VerifyOptions {
  /** Digests already used to settle a task. */
  consumedDigests: Set<string>;
  /** Registered attestors. Defaults to the local simulation attestor for simulation proofs. */
  registeredAttestors?: string[];
  now?: number;
}

const CLOCK_SKEW_MS = 5 * 60 * 1000;

/**
 * Six-step verification of a Primus zkTLS attestation.
 * Pure, deterministic, and mirrors ProofPayEscrow.settle() on-chain checks.
 */
export async function verifyAttestation(
  att: Attestation,
  task: Task,
  worker: Worker,
  opts: VerifyOptions,
): Promise<VerificationResult> {
  const now = opts.now ?? Date.now();
  const steps: VerifyStep[] = [];
  const digest = attestationDigest(att);

  // 1. Signature valid: recover signer over the canonical digest
  let recovered: string | null = null;
  let sigOk = false;
  let sigDetail = "No signature present.";
  const sig = att.signatures[0];
  if (sig && sig.startsWith("0x") && sig.length >= 130) {
    try {
      recovered = (await recoverAddress({ hash: digest, signature: sig as Hex })).toLowerCase();
      const claimed = att.attestors[0]?.attestorAddr?.toLowerCase();
      sigOk = !!recovered && (!claimed || recovered === claimed);
      sigDetail = sigOk
        ? `Signed by ${recovered.slice(0, 10)}…${recovered.slice(-6)} over digest ${digest.slice(0, 10)}…`
        : `Recovered ${recovered} does not match claimed attestor ${claimed}.`;
    } catch {
      sigDetail = "Signature could not be recovered.";
    }
  }
  steps.push({ id: "signature_valid", label: "Signature is valid", ok: sigOk, detail: sigDetail, code: sigOk ? undefined : "proof_invalid" });

  // 2. Attestor is registered
  const allowed = (opts.registeredAttestors ?? [SIM_ATTESTOR_ADDRESS]).map((a) => a.toLowerCase());
  const attOk = !!recovered && allowed.includes(recovered);
  steps.push({
    id: "attestor_registered",
    label: "Attestor is registered",
    ok: attOk,
    detail: attOk
      ? att.simulated
        ? "Local simulation attestor (synthetic — never valid on-chain)."
        : "Attestor is in the Primus registry."
      : `Signer ${recovered ?? "none"} is not in the registered attestor set.`,
    code: attOk ? undefined : "attestor_unknown",
  });

  // 3. Bound to this task (beneficiary + collision-safe condition hash + legacy compatibility + additionParams)
  const recipientMatch = att.recipient.toLowerCase() === worker.address.toLowerCase();
  const attCondHash = conditionHashFromParts(att.request.url, att.attConditions);
  const legacyCondHash = keccak256(encodePacked(["string", "string"], [att.request.url, att.attConditions]));
  const hashMatch =
    attCondHash.toLowerCase() === task.conditionHash.toLowerCase() ||
    legacyCondHash.toLowerCase() === task.conditionHash.toLowerCase();
  const paramsMatch = att.additionParams === taskAdditionParams(task.id, task.conditionHash);
  const boundOk = recipientMatch && hashMatch && paramsMatch;
  const boundCode: ProofErrorCode | undefined = !recipientMatch ? "wrong_beneficiary" : !boundOk ? "not_bound" : undefined;
  steps.push({
    id: "bound_to_task",
    label: "Bound to this task",
    ok: boundOk,
    detail: !recipientMatch
      ? `Proof beneficiary ${att.recipient.slice(0, 10)}… does not match worker ${worker.address.slice(0, 10)}….`
      : !hashMatch
        ? "Attested URL or condition does not match this task's rule hash."
        : !paramsMatch
          ? "Task ID in additionParams does not match this task."
          : `Bound to ${task.id}, beneficiary ${worker.address.slice(0, 10)}…, and rule hash.`,
    code: boundCode,
  });

  // 4. Not replayed
  const notReplayed = !opts.consumedDigests.has(digest.toLowerCase());
  steps.push({
    id: "not_replayed",
    label: "Not used before",
    ok: notReplayed,
    detail: notReplayed ? "Digest has not been consumed by any settlement." : "This proof digest was already used to settle a task.",
    code: notReplayed ? undefined : "replayed",
  });

  // 5. Within the task window (guard against millisecond timestamps matching ProofPayEscrow.sol)
  const fundedMs = task.fundedAt ? Date.parse(task.fundedAt) : Date.parse(task.createdAt);
  const deadlineMs = Date.parse(task.deadline);
  const attMs = att.timestamp > 1e12 ? att.timestamp : att.timestamp * 1000;
  const inWindow = attMs >= fundedMs - CLOCK_SKEW_MS && attMs <= deadlineMs && attMs <= now + CLOCK_SKEW_MS;
  steps.push({
    id: "within_window",
    label: "Inside the task window",
    ok: inWindow,
    detail: inWindow
      ? `Attested at ${new Date(attMs).toISOString()} (between funding and deadline).`
      : `Attestation timestamp ${new Date(attMs).toISOString()} is outside [${new Date(fundedMs).toISOString()}, ${task.deadline}].`,
    code: inWindow ? undefined : "outside_window",
  });

  // 6. Condition satisfied
  let condOk = false;
  let condDetail = "Attested data did not show the condition held.";
  try {
    const parsed = JSON.parse(att.data) as Record<string, unknown>;
    const v = parsed[task.condition.metric];
    condOk = v === true || v === "true" || v === 1 || v === "1";
    condDetail = condOk
      ? `Attestor confirmed ${task.condition.metric} ${task.condition.op} ${task.condition.threshold} (raw value kept private).`
      : `Attestor reported ${task.condition.metric} did not meet ${task.condition.op} ${task.condition.threshold}.`;
  } catch {
    condDetail = "Attested data payload is not valid JSON.";
  }
  steps.push({
    id: "condition_satisfied",
    label: "Condition was met",
    ok: condOk,
    detail: condDetail,
    code: condOk ? undefined : "condition_not_met",
  });

  const firstFail = steps.find((s) => !s.ok);
  return { ok: !firstFail, steps, error: firstFail?.code, verifiedAt: new Date(now).toISOString() };
}
