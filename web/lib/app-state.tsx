"use client";

// App-wide state: the network in use and the owner's Adena connection.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_NET, pickNet, type NetKey } from "@/lib/config";
import { connect as adenaConnect, currentAccount, WalletError } from "@/lib/adena";

type WalletStatus = "disconnected" | "connecting" | "connected";

type AppState = {
  net: NetKey;
  setNet: (n: NetKey) => void;
  status: WalletStatus;
  address?: string;
  walletError: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
};

const Ctx = createContext<AppState | null>(null);
const REMEMBER = "imprest:wallet";

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [net, setNetState] = useState<NetKey>(DEFAULT_NET);
  const [status, setStatus] = useState<WalletStatus>("disconnected");
  const [address, setAddress] = useState<string>();
  const [walletError, setWalletError] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("net");
    if (p) setNetState(pickNet(p));
    if (localStorage.getItem(REMEMBER) === "1") {
      // Adena may inject a moment after load
      const t = window.setTimeout(async () => {
        const acc = await currentAccount();
        if (acc) {
          setAddress(acc.address);
          setStatus("connected");
        }
      }, 300);
      return () => window.clearTimeout(t);
    }
  }, []);

  const setNet = useCallback((n: NetKey) => {
    setNetState(n);
    const u = new URL(window.location.href);
    u.searchParams.set("net", n);
    window.history.replaceState(null, "", u.toString());
  }, []);

  const connect = useCallback(async () => {
    setWalletError(null);
    setStatus("connecting");
    try {
      const a = await adenaConnect();
      setAddress(a);
      setStatus("connected");
      localStorage.setItem(REMEMBER, "1");
    } catch (e) {
      setStatus("disconnected");
      setWalletError(e instanceof WalletError ? e.message : "Could not reach Adena.");
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(undefined);
    setStatus("disconnected");
    localStorage.removeItem(REMEMBER);
  }, []);

  const v = useMemo(
    () => ({ net, setNet, status, address, walletError, connect, disconnect }),
    [net, setNet, status, address, walletError, connect, disconnect],
  );
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside AppStateProvider");
  return v;
}
