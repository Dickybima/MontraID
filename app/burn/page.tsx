"use client";

import { config, isPreview } from "@/lib/config";
import { useStore } from "@/lib/store";
import { formatNative } from "@/lib/names";

// Sample cumulative burn per day, shown in preview mode only.
const DAYS = ["Nov 18", "Nov 19", "Nov 20", "Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25", "Nov 26", "Nov 27", "Nov 28", "Nov 29"];
const CUM = [180_000, 610_000, 980_000, 1_420_000, 1_700_000, 2_050_000, 2_480_000, 2_910_000, 3_260_000, 3_640_000, 3_990_000, 4_281_930];

export default function Burn() {
  const { names, stats } = useStore();
  const max = CUM[CUM.length - 1];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <p className="font-mono text-xs uppercase tracking-wider text-brand">Analytics</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">${config.burnToken} buyback & burn</h1>
      <p className="mt-3 max-w-2xl text-ink-2">
        {config.burnShare * 100}% of every name fee is swapped from {config.chain.nativeSymbol} into ${config.burnToken} and sent to{" "}
        <span className="break-all font-mono text-sm">{config.burnAddress}</span>.{isPreview ? " Figures below are sample data until the contracts are live." : ""}
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-4">
        {[
          [`$${config.burnToken} burned`, stats ? Math.round(stats.burned).toLocaleString("en-US") : "…"],
          [`${config.chain.nativeSymbol} spent on buybacks`, stats ? formatNative(stats.spent) : "…"],
          ["Names registered", names.length.toString()],
          ["Tokens launched", names.filter((n) => n.token).length.toString()],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <p className="text-xs text-ink-3">{k}</p>
            <p className="mt-1 text-xl font-bold">{v}</p>
          </div>
        ))}
      </div>

      {isPreview && <div className="card mt-6 p-6">
        <p className="font-semibold">Cumulative ${config.burnToken} burned</p>
        <div className="mt-6 flex h-56 items-end gap-1.5 sm:gap-3" role="img" aria-label="Bar chart of cumulative burn per day">
          {CUM.map((v, i) => (
            <div key={DAYS[i]} className="group flex flex-1 flex-col items-center gap-2">
              <span className="hidden text-[10px] text-ink-3 group-hover:block">{(v / 1e6).toFixed(2)}M</span>
              <div className="w-full rounded-t-md bg-brand/80 transition group-hover:bg-brand" style={{ height: `${(v / max) * 180}px` }} />
              <span className="hidden text-[10px] text-ink-3 sm:block">{DAYS[i].slice(4)}</span>
            </div>
          ))}
        </div>
      </div>}

      <div className="card mt-6 p-6 text-sm">
        <p className="font-semibold">How the split works</p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-ink-2">
          <li>You pay a name fee in {config.chain.nativeSymbol}.</li>
          <li>The splitter contract sends half to the team and half to the buyback contract.</li>
          <li>The buyback contract has no withdraw function. It can only swap {config.chain.nativeSymbol} for ${config.burnToken}.</li>
          <li>The swapped ${config.burnToken} goes straight to the burn address in the same transaction.</li>
        </ol>
      </div>
    </div>
  );
}
