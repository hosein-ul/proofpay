"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Address } from "viem";
import { toast } from "sonner";
import { CHAINS, DEFAULT_CHAIN_KEY, type SupportedChainKey } from "@/lib/chains";
import { connectWallet, signInWithWallet } from "@/lib/client/wallet";
import type { Mode } from "@/lib/domain/types";

export type RoleView = "payer" | "worker" | "auditor";

interface AppCtx {
  mode: Mode;
  role: RoleView;
  setRole: (r: RoleView) => void;
  chainKey: SupportedChainKey;
  setChainKey: (k: SupportedChainKey) => void;
  walletAddress: Address | null;
  authenticatedAddress: Address | null;
  connecting: boolean;
  connectAndSignIn: (targetChain?: SupportedChainKey) => Promise<Address | null>;
  disconnectWallet: () => Promise<void>;
  paletteOpen: boolean;
  setPaletteOpen: (o: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (o: boolean) => void;
  activityOpen: boolean;
  setActivityOpen: (o: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (o: boolean) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ mode, children }: { mode: Mode; children: React.ReactNode }) {
  const [role, setRoleState] = useState<RoleView>("payer");
  const [chainKey, setChainKeyState] = useState<SupportedChainKey>(DEFAULT_CHAIN_KEY);
  const [walletAddress, setWalletAddress] = useState<Address | null>(null);
  const [authenticatedAddress, setAuthenticatedAddress] = useState<Address | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try {
      const r = localStorage.getItem("pp-role");
      if (r === "payer" || r === "worker" || r === "auditor") setRoleState(r);
      const c = localStorage.getItem("pp-chain");
      if (c === "base" || c === "base-sepolia") setChainKeyState(c);
    } catch {}

    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; address?: Address | null } | null) => {
        if (data?.authenticated && data.address) {
          setAuthenticatedAddress(data.address);
          setWalletAddress(data.address);
        }
      })
      .catch(() => {});
  }, []);

  const setRole = useCallback((r: RoleView) => {
    setRoleState(r);
    try {
      localStorage.setItem("pp-role", r);
    } catch {}
  }, []);

  const setChainKey = useCallback((k: SupportedChainKey) => {
    setChainKeyState(k);
    try {
      localStorage.setItem("pp-chain", k);
    } catch {}
    toast.message(`Switched to ${CHAINS[k].name}`, {
      description: `Canonical Circle USDC (${CHAINS[k].usdcAddress.slice(0, 8)}…${CHAINS[k].usdcAddress.slice(-4)})`,
    });
  }, []);

  const connectAndSignIn = useCallback(
    async (targetChain?: SupportedChainKey): Promise<Address | null> => {
      const target = targetChain ?? chainKey;
      setConnecting(true);
      try {
        const { address } = await connectWallet(target);
        setWalletAddress(address);
        if (target !== chainKey) setChainKeyState(target);
        const verifiedAddr = await signInWithWallet(address, target);
        setAuthenticatedAddress(verifiedAddr);
        toast.success("Wallet authenticated", {
          description: `${verifiedAddr.slice(0, 6)}…${verifiedAddr.slice(-4)} on ${CHAINS[target].name}`,
        });
        return verifiedAddr;
      } catch (err) {
        toast.error("Wallet connection failed", {
          description: err instanceof Error ? err.message : "Could not connect wallet.",
        });
        return null;
      } finally {
        setConnecting(false);
      }
    },
    [chainKey],
  );

  const disconnectWallet = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {}
    setWalletAddress(null);
    setAuthenticatedAddress(null);
    toast.message("Wallet signed out");
  }, []);

  const value = useMemo(
    () => ({
      mode,
      role,
      setRole,
      chainKey,
      setChainKey,
      walletAddress,
      authenticatedAddress,
      connecting,
      connectAndSignIn,
      disconnectWallet,
      paletteOpen,
      setPaletteOpen,
      shortcutsOpen,
      setShortcutsOpen,
      activityOpen,
      setActivityOpen,
      mobileNavOpen,
      setMobileNavOpen,
    }),
    [
      mode,
      role,
      setRole,
      chainKey,
      setChainKey,
      walletAddress,
      authenticatedAddress,
      connecting,
      connectAndSignIn,
      disconnectWallet,
      paletteOpen,
      shortcutsOpen,
      activityOpen,
      mobileNavOpen,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
