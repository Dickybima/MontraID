"use client";

import Link from "next/link";
import { useState } from "react";
import { config } from "@/lib/config";
import { useStore } from "@/lib/store";
import { formatNative, formatUsd, fullName, normalize, priceUsd, shortAddr, tickerOf, usdToNative, validate, yearlyUsd } from "@/lib/names";
import { Avatar } from "./Avatar";

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const LINK_URL: Record<string, (v: string) => string> = {
  x: (v) => `https://x.com/${v}`,
  github: (v) => `https://github.com/${v}`,
  farcaster: (v) => `https://warpcast.com/${v}`,
  web: (v) => `https://${v}`,
};

export function NameView({ raw }: { raw: string }) {
  const label = normalize(raw);
  const v = validate(label);
  const { find } = useStore();

  if (!raw.toLowerCase().endsWith(`.${config.suffix}`) || !v.ok) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="text-2xl font-bold">Not a valid .{config.suffix} name</h1>
        <p className="mt-2 text-ink-2">{v.ok ? `Names end in .${config.suffix}.` : v.reason}</p>
        <Link href="/" className="btn btn-brand mt-6">Back to search</Link>
      </div>
    );
  }

  const rec = find(label);
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <Avatar label={label} size={88} />
        <div className="min-w-0">
          <h1 className="break-all text-3xl font-bold tracking-tight sm:text-4xl">
            {label}
            <span className="text-ink-3">.{config.suffix}</span>
          </h1>
          <p className="mt-1 text-sm text-ink-3">
            {rec ? `Registered ${fmtDate(rec.registeredAt)} · owned by ${shortAddr(rec.owner)}` : "Not registered yet"}
          </p>
        </div>
      </div>
      <div className="mt-8">{rec ? <Profile label={label} /> : <Register label={label} />}</div>
    </div>
  );
}

function Register({ label }: { label: string }) {
  const { wallet, connect, register, mine } = useStore();
  const [years, setYears] = useState(1);
  const [done, setDone] = useState(false);
  const full = mine.length >= config.pricing.maxNamesPerWallet;
  const usd = priceUsd(label, years, mine.length);
  const extra = mine.length >= 2 ? config.pricing.extraPerNameAfterTwo : 0;

  return (
    <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
      <div className="card p-6">
        <span className="rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok">available</span>
        <h2 className="mt-4 text-xl font-semibold">Claim {fullName(label)}</h2>
        <p className="mt-1 text-sm text-ink-2">
          It becomes an NFT in your wallet. You can launch <span className="font-mono">${tickerOf(label)}</span> from it on{" "}
          {config.launchpad.name} any time.
        </p>

        <p className="mt-6 text-sm font-medium">Registration period</p>
        <div className="mt-2 flex items-center gap-2">
          <button className="btn btn-ghost !px-3" onClick={() => setYears((y) => Math.max(1, y - 1))} aria-label="Fewer years">−</button>
          <span className="w-24 text-center font-semibold">{years} year{years > 1 ? "s" : ""}</span>
          <button className="btn btn-ghost !px-3" onClick={() => setYears((y) => Math.min(10, y + 1))} aria-label="More years">+</button>
        </div>

        <div className="mt-6">
          {done ? (
            <div className="rounded-xl bg-ok-soft p-4 text-sm text-ok">
              {fullName(label)} is yours (preview). <Link href="/dashboard" className="font-semibold underline">Open dashboard</Link>
            </div>
          ) : !wallet ? (
            <button className="btn btn-brand w-full" onClick={connect}>Connect wallet to claim</button>
          ) : full ? (
            <p className="text-sm text-bad">This wallet already holds {config.pricing.maxNamesPerWallet} names, the maximum.</p>
          ) : (
            <button
              className="btn btn-brand w-full"
              onClick={() => {
                register(label, years);
                setDone(true);
              }}
            >
              Claim for {formatNative(usdToNative(usd))}
            </button>
          )}
        </div>
      </div>

      <div className="card h-fit p-6 text-sm">
        <p className="font-semibold">Price</p>
        <dl className="mt-3 space-y-2">
          <div className="flex justify-between"><dt className="text-ink-2">{formatUsd(yearlyUsd(label))} × {years} yr</dt><dd>{formatUsd(yearlyUsd(label) * years)}</dd></div>
          {extra > 0 && <div className="flex justify-between"><dt className="text-ink-2">3rd+ name surcharge</dt><dd>{formatUsd(extra)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{formatUsd(usd)}</dd></div>
          <div className="flex justify-between text-ink-3"><dt>In {config.chain.nativeSymbol}</dt><dd className="font-mono">{formatNative(usdToNative(usd))}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-ink-3">
          {config.burnShare * 100}% of this fee buys back and burns ${config.burnToken}. Plus {config.chain.name} gas.
        </p>
      </div>
    </div>
  );
}

function Profile({ label }: { label: string }) {
  const { find, wallet, launch, extend, setPrimary, primary, updateProfile } = useStore();
  const rec = find(label)!;
  const isOwner = !!wallet && wallet.toLowerCase() === rec.owner.toLowerCase();
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(rec.bio);

  return (
    <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
      <div className="space-y-4">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <p className="font-semibold">Bio</p>
            {isOwner && !editing && <button className="text-sm text-brand" onClick={() => setEditing(true)}>Edit</button>}
          </div>
          {editing ? (
            <div className="mt-3 space-y-2">
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                rows={3}
                className="w-full rounded-xl border border-line-2 bg-card-2 p-3 text-sm outline-none focus:border-brand"
              />
              <div className="flex gap-2">
                <button className="btn btn-brand !py-1.5" onClick={() => { updateProfile(label, bio); setEditing(false); }}>Save</button>
                <button className="btn btn-ghost !py-1.5" onClick={() => { setBio(rec.bio); setEditing(false); }}>Cancel</button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-ink-2">{rec.bio || "No bio yet."}</p>
          )}
          {rec.links.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {rec.links.map((l) => (
                <a key={l.kind + l.value} href={LINK_URL[l.kind](l.value)} target="_blank" rel="noreferrer" className="rounded-full border border-line px-3 py-1 text-sm text-ink-2 hover:border-brand hover:text-ink">
                  {l.kind === "web" ? l.value : `@${l.value}`} <span className="text-ink-3">· {l.kind}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6 text-sm">
          <p className="font-semibold">Details</p>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Owner</dt><dd className="font-mono">{shortAddr(rec.owner)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Registered</dt><dd>{fmtDate(rec.registeredAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Expires</dt><dd>{fmtDate(rec.expiresAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Network</dt><dd>{config.chain.name}</dd></div>
          </dl>
          {isOwner && (
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="btn btn-ghost !py-1.5" onClick={() => extend(label, 1)}>Extend 1 year</button>
              <button className="btn btn-ghost !py-1.5" disabled={primary === label} onClick={() => setPrimary(label)}>
                {primary === label ? "Primary name" : "Set as primary"}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card h-fit p-6">
        <p className="font-semibold">Token</p>
        {rec.token ? (
          <>
            <p className="mt-3 font-mono text-3xl font-bold text-brand">${rec.token.ticker}</p>
            <p className="mt-1 text-sm text-ink-3">Launched {fmtDate(rec.token.launchedAt)} on {config.launchpad.name}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Market cap</dt><dd>{rec.token.marketCapUsd ? formatUsd(rec.token.marketCapUsd) : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-2">24h</dt><dd className={rec.token.change24h >= 0 ? "text-ok" : "text-bad"}>{rec.token.change24h >= 0 ? "+" : ""}{rec.token.change24h.toFixed(1)}%</dd></div>
            </dl>
            <a href={config.launchpad.url} target="_blank" rel="noreferrer" className="btn btn-ghost mt-5 w-full">Trade on {config.launchpad.name} ↗</a>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-ink-2">
              No token yet. The owner can launch <span className="font-mono">${tickerOf(label)}</span> on {config.launchpad.name}.
            </p>
            {isOwner && <button className="btn btn-brand mt-5 w-full" onClick={() => launch(label)}>Launch ${tickerOf(label)}</button>}
          </>
        )}
      </div>
    </div>
  );
}
