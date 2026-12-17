/** Browser side of Live mode. The attestation can only be produced here: the Primus extension runs the TLS session. */
import type { SupportedChainKey } from "@/lib/chains";

interface PrimusSdkAttestation {
  recipient: string;
  request: { url: string; header: string; method: string; body: string };
  reponseResolve: { keyName: string; parseType: string; parsePath: string }[];
  data: string;
  attConditions: string;
  timestamp: number;
  additionParams: string;
  attestors: { attestorAddr: string; url: string }[];
  signatures: string[];
}

export async function runPrimusAttestation(
  taskId: string,
  chainKey?: SupportedChainKey,
): Promise<Record<string, unknown>> {
  const r = await fetch(`/api/tasks/${taskId}/proof/prepare`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(chainKey ? { chainKey } : {}),
  });
  const prep = await r.json();
  if (!r.ok) {
    throw new Error(prep.error?.message ?? "Couldn’t prepare the Primus attestation request.");
  }

  if (typeof window !== "undefined" && !window.primus) {
    throw new Error(
      "Primus zkTLS browser extension was not detected. Install and unlock the Primus extension, then try again.",
    );
  }

  // Loaded only when a Live proof is started: the SDK pulls in crypto deps that Simulation never needs.
  const { PrimusZKTLS } = await import("@primuslabs/zktls-js-sdk");
  const zk = new PrimusZKTLS();
  await zk.init(prep.appId); // appId is public; PRIMUS_APP_SECRET never leaves the server
  const att = (await zk.startAttestation(prep.attRequest)) as unknown as PrimusSdkAttestation;

  if (!att || typeof att !== "object" || !att.request || !Array.isArray(att.signatures) || att.signatures.length === 0) {
    throw new Error("Primus extension returned an incomplete attestation payload.");
  }

  if (!zk.verifyAttestation(att as never)) {
    throw new Error("The Primus SDK could not verify this attestation’s signature.");
  }

  return att as unknown as Record<string, unknown>;
}
