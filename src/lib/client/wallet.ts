"use client";

import { createPublicClient, createWalletClient, custom, http, parseAbi, type Address, type Hex } from "viem";
import { base, baseSepolia } from "viem/chains";
import { CHAINS, type SupportedChainKey } from "@/lib/chains";

const ERC20_ABI = parseAbi([
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
]);

const ESCROW_ABI = [
  {
    type: "function",
    name: "createTask",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "beneficiary", type: "address" },
      { name: "amount", type: "uint128" },
      { name: "deadline", type: "uint64" },
      { name: "urlHash", type: "bytes32" },
      { name: "conditionsHash", type: "bytes32" },
      { name: "additionParamsHash", type: "bytes32" },
      { name: "dataHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "fund",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "settle",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "bytes32" },
      {
        name: "a",
        type: "tuple",
        components: [
          { name: "recipient", type: "address" },
          {
            name: "request",
            type: "tuple",
            components: [
              { name: "url", type: "string" },
              { name: "header", type: "string" },
              { name: "method", type: "string" },
              { name: "body", type: "string" },
            ],
          },
          {
            name: "reponseResolve",
            type: "tuple[]",
            components: [
              { name: "keyName", type: "string" },
              { name: "parseType", type: "string" },
              { name: "parsePath", type: "string" },
            ],
          },
          { name: "data", type: "string" },
          { name: "attConditions", type: "string" },
          { name: "timestamp", type: "uint64" },
          { name: "additionParams", type: "string" },
          {
            name: "attestors",
            type: "tuple[]",
            components: [
              { name: "attestorAddr", type: "address" },
              { name: "url", type: "string" },
            ],
          },
          { name: "signatures", type: "bytes[]" },
        ],
      },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "refund",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "dispute",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "bytes32" }],
    outputs: [],
  },
  {
    type: "function",
    name: "resolve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "bytes32" },
      { name: "releaseToBeneficiary", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

type Eip1193 = Parameters<typeof custom>[0] & {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getProvider(): Eip1193 {
  const eth = (window as unknown as { ethereum?: Eip1193 }).ethereum;
  if (!eth) throw new Error("No EVM wallet detected. Install MetaMask, Rabby, or Coinbase Wallet.");
  return eth;
}

function viemChainFor(key: SupportedChainKey) {
  return key === "base" ? base : baseSepolia;
}

function publicClientFor(key: SupportedChainKey) {
  return createPublicClient({ chain: viemChainFor(key), transport: http(CHAINS[key].rpcUrl) });
}

function walletClientFor(key: SupportedChainKey, account: Address) {
  return createWalletClient({ account, chain: viemChainFor(key), transport: custom(getProvider()) });
}

function requireEscrow(key: SupportedChainKey): Address {
  const cfg = CHAINS[key];
  if (!cfg.escrowAddress) {
    throw new Error(
      `ProofPayEscrow is not yet configured for ${cfg.name}. Set ${key === "base" ? "NEXT_PUBLIC_BASE_ESCROW_ADDRESS" : "NEXT_PUBLIC_SEPOLIA_ESCROW_ADDRESS"} in your environment.`,
    );
  }
  return cfg.escrowAddress;
}

export async function connectWallet(chainKey: SupportedChainKey): Promise<{ address: Address; chainKey: SupportedChainKey }> {
  const eth = getProvider();
  const target = CHAINS[chainKey];
  const accounts = (await eth.request({ method: "eth_requestAccounts" })) as Address[];
  if (!accounts.length) throw new Error("Wallet connection rejected.");

  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: target.hexId }] });
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 4902) {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: target.hexId,
            chainName: target.name,
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: [target.rpcUrl],
            blockExplorerUrls: [target.explorerUrl],
          },
        ],
      });
    } else {
      throw err;
    }
  }
  return { address: accounts[0], chainKey };
}

export async function signInWithWallet(address: Address, chainKey: SupportedChainKey): Promise<Address> {
  const nonceRes = await fetch("/api/auth/nonce", { cache: "no-store" });
  const nonceJson = await nonceRes.json();
  if (!nonceRes.ok || !nonceJson.nonce) throw new Error(nonceJson.error?.message ?? "Could not fetch sign-in nonce.");

  const chainId = CHAINS[chainKey].id;
  const message = [
    "ProofPay wants you to sign in with your Ethereum account:",
    address,
    "",
    "Authenticate to manage live ProofPay escrows on Base.",
    `Chain ID: ${chainId}`,
    `Nonce: ${nonceJson.nonce}`,
  ].join("\n");

  const client = walletClientFor(chainKey, address);
  const signature = await client.signMessage({ account: address, message });

  const verifyRes = await fetch("/api/auth/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address, signature, nonce: nonceJson.nonce, chainId }),
  });
  const verifyJson = await verifyRes.json();
  if (!verifyRes.ok) throw new Error(verifyJson.error?.message ?? "Wallet sign-in failed.");
  return verifyJson.address as Address;
}

export async function createAndFundTaskOnChain(params: {
  chainKey: SupportedChainKey;
  account: Address;
  taskIdBytes32: Hex;
  beneficiary: Address;
  amountAtomic: bigint;
  deadlineSec: bigint;
  urlHash: Hex;
  conditionsHash: Hex;
  additionParamsHash: Hex;
  dataHash: Hex;
}): Promise<{ createTx: Hex; approveTx: Hex | null; fundTx: Hex }> {
  const escrow = requireEscrow(params.chainKey);
  const cfg = CHAINS[params.chainKey];
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);

  const createTx = await wallet.writeContract({
    address: escrow,
    abi: ESCROW_ABI,
    functionName: "createTask",
    args: [
      params.taskIdBytes32,
      params.beneficiary,
      params.amountAtomic,
      params.deadlineSec,
      params.urlHash,
      params.conditionsHash,
      params.additionParamsHash,
      params.dataHash,
    ],
  });
  await pub.waitForTransactionReceipt({ hash: createTx });

  const currentAllowance = await pub.readContract({
    address: cfg.usdcAddress,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [params.account, escrow],
  });

  let approveTx: Hex | null = null;
  if (currentAllowance < params.amountAtomic) {
    approveTx = await wallet.writeContract({
      address: cfg.usdcAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [escrow, params.amountAtomic],
    });
    await pub.waitForTransactionReceipt({ hash: approveTx });
  }

  const fundTx = await wallet.writeContract({
    address: escrow,
    abi: ESCROW_ABI,
    functionName: "fund",
    args: [params.taskIdBytes32],
  });
  await pub.waitForTransactionReceipt({ hash: fundTx });

  return { createTx, approveTx, fundTx };
}

export async function settleOnChain(params: {
  chainKey: SupportedChainKey;
  account: Address;
  taskIdBytes32: Hex;
  attestation: Record<string, unknown>;
}): Promise<Hex> {
  const escrow = requireEscrow(params.chainKey);
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);

  const raw = params.attestation as {
    recipient: Address;
    request: { url: string; header?: string; method?: string; body?: string };
    reponseResolve?: { keyName: string; parseType: string; parsePath: string }[];
    responseResolve?: { keyName: string; parseType: string; parsePath: string }[];
    data: string;
    attConditions: string;
    timestamp: number | bigint;
    additionParams: string;
    attestors: { attestorAddr: Address; url: string }[];
    signatures: Hex[];
  };

  const resolveArr = raw.reponseResolve ?? raw.responseResolve ?? [];
  const txHash = await wallet.writeContract({
    address: escrow,
    abi: ESCROW_ABI,
    functionName: "settle",
    args: [
      params.taskIdBytes32,
      {
        recipient: raw.recipient,
        request: {
          url: raw.request.url,
          header: raw.request.header ?? "",
          method: raw.request.method ?? "GET",
          body: raw.request.body ?? "",
        },
        reponseResolve: resolveArr,
        data: raw.data,
        attConditions: raw.attConditions,
        timestamp: BigInt(raw.timestamp),
        additionParams: raw.additionParams,
        attestors: raw.attestors,
        signatures: raw.signatures,
      },
    ],
  });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}

export async function refundOnChain(params: { chainKey: SupportedChainKey; account: Address; taskIdBytes32: Hex }): Promise<Hex> {
  const escrow = requireEscrow(params.chainKey);
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);
  const txHash = await wallet.writeContract({ address: escrow, abi: ESCROW_ABI, functionName: "refund", args: [params.taskIdBytes32] });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}

export async function disputeOnChain(params: { chainKey: SupportedChainKey; account: Address; taskIdBytes32: Hex }): Promise<Hex> {
  const escrow = requireEscrow(params.chainKey);
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);
  const txHash = await wallet.writeContract({ address: escrow, abi: ESCROW_ABI, functionName: "dispute", args: [params.taskIdBytes32] });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}

export async function resolveOnChain(params: {
  chainKey: SupportedChainKey;
  account: Address;
  taskIdBytes32: Hex;
  releaseToBeneficiary: boolean;
}): Promise<Hex> {
  const escrow = requireEscrow(params.chainKey);
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);
  const txHash = await wallet.writeContract({
    address: escrow,
    abi: ESCROW_ABI,
    functionName: "resolve",
    args: [params.taskIdBytes32, params.releaseToBeneficiary],
  });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}

export async function claimOnChain(params: { chainKey: SupportedChainKey; account: Address }): Promise<Hex> {
  const escrow = requireEscrow(params.chainKey);
  const pub = publicClientFor(params.chainKey);
  const wallet = walletClientFor(params.chainKey, params.account);
  const txHash = await wallet.writeContract({ address: escrow, abi: ESCROW_ABI, functionName: "claim", args: [] });
  await pub.waitForTransactionReceipt({ hash: txHash });
  return txHash;
}
