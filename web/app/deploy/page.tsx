"use client";

// Deploy the realm from the browser with Adena. The package lands under the
// connected account's own namespace: gno.land/r/<address>/imprest.

import { useEffect, useState } from "react";
import { NETS, realmPath } from "@/lib/config";
import { deployRealm } from "@/lib/adena";
import { qevalJSON } from "@/lib/chain/rpc";
import { useApp } from "@/lib/app-state";
import { Button, GnowebLink, NetPicker, Notice, Page, Panel, TxLink } from "@/components/ui";
import realm from "@/lib/realm-files.json";

type Files = { name: string; body: string }[];

export default function DeployPage() {
  const app = useApp();
  const { net, address } = app;
  const files = realm as Files;
  const [state, setState] = useState<"unknown" | "absent" | "present">("unknown");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ ok: boolean; text: string; hash?: string; height?: number } | null>(null);
  const path = address ? realmPath(address) : "";

  useEffect(() => {
    if (!address) return;
    setState("unknown");
    qevalJSON(net, realmPath(address), "TotalsJSON()")
      .then(() => setState("present"))
      .catch(() => setState("absent"));
  }, [net, address]);

  const bytes = files.reduce((n, f) => n + f.body.length, 0);

  return (
    <Page
      kicker="Deploy"
      title={<>Put the book <em>on chain.</em></>}
      lede={<p>For the person running this site. Adena signs one package upload under your own address. Nothing else is sent.</p>}
    >
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <NetPicker />
        {!address && (
          <Button onClick={() => void app.connect()} busy={app.status === "connecting"}>
            Connect Adena
          </Button>
        )}
      </div>
      {app.walletError && <Notice tone="refused">{app.walletError}</Notice>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="The package">
          <ul className="divide-y divide-hairline border-y border-hairline font-mono text-sm">
            {files.map((f) => (
              <li key={f.name} className="flex justify-between py-2">
                <span className="text-ink">{f.name}</span>
                <span className="text-ink-faint">{f.body.length.toLocaleString("en-US")} bytes</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 font-mono text-[0.7rem] text-ink-faint">{bytes.toLocaleString("en-US")} bytes, tests left out</p>
        </Panel>

        <Panel title="Where it goes">
          {address ? (
            <>
              <p className="break-all font-mono text-sm text-ink">{path}</p>
              <p className="mt-2 text-sm text-ink-soft">
                on {NETS[net].name} ({NETS[net].chainId}).{" "}
                {state === "present" ? "It is already there." : state === "absent" ? "Not readable yet." : "Checking…"}
              </p>
              {net === "mainnet" && state === "absent" && (
                <p className="mt-2 text-sm text-ink-soft">
                  On gnoland-1 a new package waits for the network&apos;s approval check (GPAS) before anyone can read or call it, usually about an hour.
                  If you have already deployed from this account, check{" "}
                  <a className="underline underline-offset-4" href={`https://gpas.gno.land/`} target="_blank" rel="noreferrer">gpas.gno.land</a> before deploying again.
                </p>
              )}
              {state === "present" ? (
                <div className="mt-4">
                  <GnowebLink href={`${NETS[net].gnoweb}/r/${address}/imprest`}>Open it on gnoweb</GnowebLink>
                </div>
              ) : (
                <Button
                  className="mt-5"
                  busy={busy}
                  disabled={state !== "absent"}
                  onClick={async () => {
                    setBusy(true);
                    setOut(null);
                    try {
                      const r = await deployRealm(net, address, files);
                      setOut({ ok: true, text: "Deployed.", hash: r.hash, height: r.height });
                      setState("present");
                    } catch (e) {
                      setOut({ ok: false, text: e instanceof Error ? e.message : String(e) });
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Deploy with Adena
                </Button>
              )}
            </>
          ) : (
            <p className="text-sm text-ink-soft">Connect the account that should own the realm.</p>
          )}
          {out && (
            <div className="mt-4">
              <Notice tone={out.ok ? "ok" : "refused"}>
                {out.text} {out.hash && <TxLink net={net} hash={out.hash} height={out.height} />}
              </Notice>
            </div>
          )}
        </Panel>
      </div>
    </Page>
  );
}
