export const UGNOT = 1_000_000;

/** ugnot to a GNOT string with up to six decimals and no trailing zeros. */
export function gnot(ugnot: number | bigint | string): string {
  const n = BigInt(typeof ugnot === "number" ? Math.trunc(ugnot) : ugnot);
  const neg = n < 0n;
  const a = neg ? -n : n;
  const whole = a / 1_000_000n;
  const frac = (a % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${w}${frac ? "." + frac : ""}`;
}

/** A GNOT amount typed by a person to ugnot, or null when it is not a clean amount. */
export function toUgnot(text: string): number | null {
  const t = text.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,6})?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  const v = Number(w) * UGNOT + Number(f.padEnd(6, "0"));
  return Number.isSafeInteger(v) && v > 0 ? v : null;
}

export function short(addr: string, head = 6, tail = 4): string {
  return addr.length > head + tail + 1 ? `${addr.slice(0, head)}…${addr.slice(-tail)}` : addr;
}

export function isAddress(a: string): boolean {
  return /^g1[02-9ac-hj-np-z]{38}$/.test(a.trim());
}

export async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexHash(b64: string): string {
  try {
    const bin = atob(b64);
    return [...bin].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("").toUpperCase();
  } catch {
    return b64;
  }
}

export function dateFromUnix(sec: number): string {
  if (!sec) return "no end date";
  return new Date(sec * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
