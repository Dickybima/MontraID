"use client";

import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { config } from "@/lib/config";
import { useStore } from "@/lib/store";
import { fullName, tickerOf } from "@/lib/names";
import { useAction } from "@/components/useAction";

export default function Launch() {
  const { run, pending, error } = useAction();
  const { wallet, connect, mine, names } = useStore();
  const recent = names.filter((n) => n.token).sort((a, b) => b.token!.launchedAt.localeCompare(a.token!.launchedAt)).slice(0, 6);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <p className="font-mono text-xs uppercase tracking-wider text-brand">Launch</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Launch your name&apos;s ticker</h1>
      <p className="mt-3 max-w-2xl text-ink-2">
        Each .{config.suffix} name can launch one token on {config.launchpad.name}, and the ticker is the name. Creator fees go to
        whoever owns the name, so they move with it if it&apos;s sold.
      </p>

      <div className="card mt-8 p-6">
        <p className="font-semibold">Your names</p>
        {!wallet ? (
          <div className="mt-4">
            <button className="btn btn-brand" disabled={pending !== null} onClick={() => run("connect", connect)}>Connect wallet</button>
            {error && <p className="mt-3 text-sm text-bad">{error}</p>}
          </div>
        ) : mine.length === 0 ? (
          <p className="mt-3 text-sm text-ink-2">
            You don&apos;t own a name yet. <Link href="/" className="text-brand underline">Find one</Link> first.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {mine.map((n) => (
              <li key={n.label} className="flex items-center gap-3 py-3">
                <Avatar label={n.label} size={36} />
                <Link href={`/${fullName(n.label)}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{fullName(n.label)}</Link>
                {n.token ? (
                  <span className="rounded-md bg-brand-soft px-2 py-1 font-mono text-sm font-semibold text-brand-ink">${n.token.ticker} live</span>
                ) : (
                  <Link className="btn btn-brand !py-1.5" href={`/${fullName(n.label)}`}>Launch ${tickerOf(n.label)}</Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="mt-12 text-xl font-semibold">Recently launched</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {recent.map((n) => (
          <Link key={n.label} href={`/${fullName(n.label)}`} className="card flex items-center gap-3 p-4 hover:border-brand">
            <Avatar label={n.label} size={36} />
            <div className="min-w-0">
              <p className="font-mono font-semibold text-brand">${n.token!.ticker}</p>
              <p className="truncate text-xs text-ink-3">from {fullName(n.label)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
