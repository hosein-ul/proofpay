import { encodeAbiParameters, keccak256, toBytes, toHex } from "viem";
import { OP_LABEL, type Condition, type Op, type Task } from "./types";

export function evaluate(op: Op, value: number, threshold: number): boolean {
  switch (op) {
    case ">=":
      return value >= threshold;
    case ">":
      return value > threshold;
    case "<=":
      return value <= threshold;
    case "<":
      return value < threshold;
    case "=":
      return value === threshold;
    case "!=":
      return value !== threshold;
  }
}

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export function conditionText(c: Pick<Condition, "metric" | "op" | "threshold" | "unit">): string {
  return `${c.metric} ${OP_LABEL[c.op]} ${nf.format(c.threshold)}${c.unit ? ` ${c.unit}` : ""}`;
}

/** The Primus `attConditions` value for a comparison: nested arrays of { field, op, value }.
 *  Source: docs.primuslabs.xyz/build/op. Kept canonical (no whitespace) so its hash is stable. */
export function attConditionsFor(c: Condition): string {
  return JSON.stringify([[{ field: c.metric, op: c.op, value: String(c.threshold) }]]);
}

/** Collision-safe conditionHash = keccak256(abi.encode(keccak256(url), keccak256(attConditions))).
 *  Avoids dynamic-string encodePacked ambiguity ("ab"+"c" == "a"+"bc") and matches ProofPayEscrow's separate hashes. */
export function conditionHashFromParts(url: string, attConditions: string): `0x${string}` {
  return keccak256(
    encodeAbiParameters(
      [{ type: "bytes32" }, { type: "bytes32" }],
      [keccak256(toBytes(url)), keccak256(toBytes(attConditions))],
    ),
  );
}

export function conditionHashOf(c: Condition): `0x${string}` {
  return conditionHashFromParts(c.url, attConditionsFor(c));
}

export function taskAdditionParams(taskId: string, conditionHash: string): string {
  return JSON.stringify({ taskId, conditionHash });
}

export function taskExpectedData(metric: string): string {
  return JSON.stringify({ [metric]: "true" });
}

export function taskIdToBytes32(id: string): `0x${string}` {
  return keccak256(toHex(id));
}

/** Exact on-chain commitment hashes passed to ProofPayEscrow.createTask(...). */
export function taskOnChainHashes(task: Pick<Task, "id" | "condition" | "conditionHash">) {
  const attConditions = attConditionsFor(task.condition);
  const additionParams = taskAdditionParams(task.id, task.conditionHash);
  const expectedData = taskExpectedData(task.condition.metric);
  return {
    taskIdBytes32: taskIdToBytes32(task.id),
    urlHash: keccak256(toBytes(task.condition.url)),
    conditionsHash: keccak256(toBytes(attConditions)),
    additionParamsHash: keccak256(toBytes(additionParams)),
    dataHash: keccak256(toBytes(expectedData)),
  };
}
