// Networks and the realm path. One deployer key serves both networks, so the
// realm path is the same on Onyx and on gnoland-1.

export type NetKey = "onyx" | "mainnet";

export type Net = {
  key: NetKey;
  chainId: string;
  name: string;
  rpc: string;
  gnoweb: string;
  /** Most storage deposit one payment line can hold, in ugnot. The chain
   * counts it against the card's daily float. Onyx runs the first realm,
   * which kept each line in two trees (measured 5,606 bytes). Mainnet runs
   * the paged ledger: a book's first line stored 4,328 bytes on gnoland-1
   * (tx bef738e5, block 2,344,720) because it also makes the first page and
   * day entry; later lines are about 1,000 to 1,200 bytes in filetests. */
  lineDeposit: number;
};

export const NETS: Record<NetKey, Net> = {
  onyx: {
    key: "onyx",
    chainId: "onyx-1",
    name: "Onyx testnet",
    rpc: "https://rpc.onyx.testnets.gno.land:443",
    gnoweb: "https://onyx.testnets.gno.land",
    lineDeposit: 600_000,
  },
  mainnet: {
    key: "mainnet",
    chainId: "gnoland-1",
    name: "Gno.land mainnet",
    rpc: "https://rpc.gno.land:443",
    gnoweb: "https://gno.land",
    lineDeposit: 450_000,
  },
};

/** The deploy account. Set once the realm is deployed; empty means not yet. */
export const DEPLOYER: string = process.env.NEXT_PUBLIC_DEPLOYER ?? "";

/** Which networks carry a live realm right now. */
export const LIVE: Record<NetKey, boolean> = {
  onyx: (process.env.NEXT_PUBLIC_LIVE_ONYX ?? "1") === "1",
  mainnet: (process.env.NEXT_PUBLIC_LIVE_MAINNET ?? "0") === "1",
};

export const DEFAULT_NET: NetKey = LIVE.mainnet ? "mainnet" : "onyx";

/** Which networks hold the published realm package. On gnoland-1 a new
 * package passes the network's approval check (GPAS) before it can be called. */
export const PUBLISHED: Record<NetKey, boolean> = {
  onyx: LIVE.onyx,
  mainnet: (process.env.NEXT_PUBLIC_PUBLISHED_MAINNET ?? "1") === "1",
};

/** The one transaction that published the realm on gnoland-1. */
export const MAINNET_DEPLOY = {
  tx: "80e038586cbb1db3bc6981907044cd4036efa7c0b1b14b404ac05b1a9b52a53a",
  height: 2_330_777,
  date: "2026-12-16",
};

export function realmPath(deployer = DEPLOYER): string {
  return `gno.land/r/${deployer || "g1deployer"}/imprest`;
}

export function isDeployed(): boolean {
  return /^g1[0-9a-z]{38}$/.test(DEPLOYER);
}

export function pickNet(v: string | null | undefined): NetKey {
  return v === "mainnet" || v === "onyx" ? v : DEFAULT_NET;
}

/** gnoweb URL for a Render path of the realm. */
export function gnowebURL(net: NetKey, renderPath = ""): string {
  const base = `${NETS[net].gnoweb}/r/${DEPLOYER || "g1deployer"}/imprest`;
  return renderPath ? `${base}:${renderPath}` : base;
}

export function gnowebSource(net: NetKey, file: string): string {
  return `${NETS[net].gnoweb}/r/${DEPLOYER || "g1deployer"}/imprest$source&file=${file}`;
}

export function gnowebAddress(net: NetKey, addr: string): string {
  return `${NETS[net].gnoweb}/u/${addr}`;
}

/** Gas table (gas units). Measured on Onyx, then 5 percent added on top. */
export const GAS: Record<string, number> = {
  // Measured on onyx-1: Pay used 5,005,866 gas on an empty book and
  // 12,215,940 on its third payment, when both payment trees rebalanced.
  // Card calls carry about twice the highest reading seen.
  OpenBook: 4_000_000,
  AddSupplier: 5_000_000,
  RemoveSupplier: 4_000_000,
  RegisterCard: 5_000_000,
  RetireCard: 4_000_000,
  Approve: 25_000_000,
  Decline: 5_000_000,
  Pay: 25_000_000,
  Ask: 15_000_000,
  addpkg: 40_000_000,
};
