"use client";

import { useEffect, useState } from "react";
import { config, isPreview } from "@/lib/config";
import { MidCA } from "@/components/MidCA";
import { shortAddr } from "@/lib/names";
import { errorText } from "@/lib/store";
import * as chain from "@/lib/chain";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: n < 1000 ? 2 : 0 });

export default function Burn() {
  const [data, setData] = useState<Awaited<ReturnType<typeof chain.loadMidBurns>> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isPreview || !config.midToken) return;
    chain.loadMidBurns().then(setData).catch((e) => setError(errorText(e)));
  }, []);

  if (!config.midToken) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">Relaunching soon</span>
        <h1 className="display mt-5 text-5xl sm:text-6xl">
          ${config.burnToken} <span className="display-i">buyback &amp; burn</span>
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-ink-2">
          ${config.burnToken} is being relaunched with the correct name. Once it is live, this page tracks every buyback and burn onchain. The
          official contract address will be posted only on @{config.x.handle} and here.
        </p>
      </div>
    );
  }

  const team = (config.contracts as { feesTo?: string; team?: string } | null)?.feesTo?.toLowerCase();
  const label = (from: string) =>
    from.toLowerCase() === team ? "MontraID treasury" : config.midDeployer && from.toLowerCase() === config.midDeployer.toLowerCase() ? "$MID deployer" : shortAddr(from);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <p className="font-mono text-xs uppercase tracking-wider text-brand">Analytics</p>
      <h1 className="display mt-2 text-5xl sm:text-6xl">
        ${config.burnToken} <span className="display-i">buyback &amp; burn</span>
      </h1>
      <p className="mt-4 max-w-2xl text-ink-2">
        Name and market fees fund buybacks of ${config.burnToken} on {config.launchpad.name}. Bought tokens are sent to the burn address{" "}
        <span className="break-all font-mono text-sm">{config.burnAddress}</span>, where nobody can ever move them.
      </p>
      <div className="mt-5">
        <MidCA />
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          [`$${config.burnToken} burned`, data ? fmt(data.burned) : "…"],
          ["Share of supply burned", data ? `${((data.burned / data.supply) * 100).toFixed(3)}%` : "…"],
          ["Burn transactions", data ? String(data.burns.length) : "…"],
        ].map(([k, v]) => (
          <div key={k} className="card p-5">
            <p className="text-xs text-ink-3">{k}</p>
            <p className="mt-1 text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>

      {error && <p className="mt-6 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p>}

      <div className="card mt-6 overflow-hidden p-0">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-semibold">Burns</p>
          <a href={`${config.chain.explorer}/address/${config.burnAddress}`} target="_blank" rel="noreferrer" className="text-sm text-brand hover:underline">
            Burn address on explorer ↗
          </a>
        </div>
        {!data ? (
          <p className="border-t border-line px-5 py-6 text-sm text-ink-3">{isPreview ? "Live data appears once the site is connected." : "Loading…"}</p>
        ) : data.burns.length === 0 ? (
          <p className="border-t border-line px-5 py-6 text-sm text-ink-3">No burns yet. The first buyback &amp; burn will show up here automatically.</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {data.burns.map((b) => (
              <li key={b.tx + b.amount} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className="text-lg">🔥</span>
                <span className="font-mono font-semibold">{fmt(b.amount)} ${config.burnToken}</span>
                <span className="text-ink-3">from {label(b.from)}</span>
                <span className="ml-auto text-ink-3">{new Date(b.time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                <a href={`${config.chain.explorer}/tx/${b.tx}`} target="_blank" rel="noreferrer" className="font-mono text-xs text-brand hover:underline">
                  {b.tx.slice(0, 10)}… ↗
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
