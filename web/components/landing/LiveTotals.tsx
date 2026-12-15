"use client";

import { useEffect, useState } from "react";
import { NETS, isDeployed, gnowebURL } from "@/lib/config";
import { readTotals, type Totals } from "@/lib/chain/imprest";
import { useApp } from "@/lib/app-state";
import { Figure, GnowebLink, NetPicker } from "@/components/ui";
import { gnot } from "@/lib/format";

export function LiveTotals() {
  const { net } = useApp();
  const [t, setT] = useState<{ v: Totals; h: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setT(null);
    setErr(null);
    if (!isDeployed()) {
      setErr("The book opens here once the realm is on chain.");
      return;
    }
    readTotals(net)
      .then((r) => live && setT({ v: r.value, h: r.height }))
      .catch(() => live && setErr(`Could not reach ${NETS[net].chainId} just now.`));
    return () => {
      live = false;
    };
  }, [net]);

  const src = t ? `read from ${NETS[net].chainId}, block ${t.h.toLocaleString("en-US")}` : err ?? `reading ${NETS[net].chainId}…`;
  const dash = "·";
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <NetPicker />
        <GnowebLink href={gnowebURL(net)}>Open the realm on gnoweb</GnowebLink>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {[
          ["Books open", t ? String(t.v.books) : dash, ""],
          ["Cards issued", t ? String(t.v.cards) : dash, ""],
          ["Payments", t ? String(t.v.payments) : dash, ""],
          ["Paid to suppliers", t ? gnot(t.v.paid) : dash, "GNOT"],
        ].map(([label, value, unit]) => (
          <div key={label} className="border-t border-hairline pt-4">
            <dt className="mb-3 text-sm text-ink-soft">{label}</dt>
            <dd className="m-0">
              <Figure value={value} unit={unit || undefined} source={src} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
