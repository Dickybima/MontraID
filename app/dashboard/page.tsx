"use client";

import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { config } from "@/lib/config";
import { useStore } from "@/lib/store";
import { fullName, shortAddr } from "@/lib/names";

export default function Dashboard() {
  const { wallet, connect, mine, primary, setPrimary, extend } = useStore();

  if (!wallet) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-2xl font-bold">My names</h1>
        <p className="mt-2 text-ink-2">Connect a wallet to see and manage your .{config.suffix} names.</p>
        <button className="btn btn-brand mt-6" onClick={connect}>Connect wallet</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My names</h1>
          <p className="mt-1 font-mono text-sm text-ink-3">{shortAddr(wallet)}</p>
        </div>
        <p className="text-sm text-ink-3">
          {mine.length} / {config.pricing.maxNamesPerWallet} names
        </p>
      </div>

      {mine.length === 0 ? (
        <div className="card mt-8 p-8 text-center">
          <p className="text-ink-2">No names yet.</p>
          <Link href="/" className="btn btn-brand mt-4">Find a name</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {mine.map((n) => (
            <div key={n.label} className="card flex flex-wrap items-center gap-4 p-4">
              <Avatar label={n.label} size={44} />
              <div className="min-w-0 flex-1">
                <Link href={`/${fullName(n.label)}`} className="font-semibold hover:underline">{fullName(n.label)}</Link>
                <p className="text-xs text-ink-3">
                  Expires {n.expiresAt}
                  {n.token && <> · <span className="font-mono text-brand">${n.token.ticker}</span></>}
                </p>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-ghost !py-1.5 text-sm" onClick={() => extend(n.label, 1)}>Extend</button>
                <button className="btn btn-ghost !py-1.5 text-sm" disabled={primary === n.label} onClick={() => setPrimary(n.label)}>
                  {primary === n.label ? "Primary" : "Make primary"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
