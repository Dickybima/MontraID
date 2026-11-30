"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { config, isPreview } from "@/lib/config";
import { useStore, type Quote } from "@/lib/store";
import { formatNative, formatUsd, fullName, normalize, shortAddr, tickerOf, validate } from "@/lib/names";
import { Avatar } from "./Avatar";
import { useAction } from "./useAction";

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const LINK_URL: Record<string, (v: string) => string> = {
  x: (v) => (v.startsWith("http") ? v : `https://x.com/${v}`),
  github: (v) => (v.startsWith("http") ? v : `https://github.com/${v}`),
  farcaster: (v) => `https://warpcast.com/${v}`,
  web: (v) => (v.startsWith("http") ? v : `https://${v}`),
};

function ErrorLine({ error }: { error: string | null }) {
  return error ? <p className="mt-3 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</p> : null;
}

export function NameView({ raw }: { raw: string }) {
  const label = normalize(raw);
  const v = validate(label);
  const { find, loading } = useStore();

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
            {loading ? "Loading…" : rec ? `Registered ${fmtDate(rec.registeredAt)} · owned by ${shortAddr(rec.owner)}` : "Not registered yet"}
          </p>
        </div>
      </div>
      <div className="mt-8">{loading ? null : rec ? <Profile label={label} /> : <Register label={label} />}</div>
    </div>
  );
}

function Register({ label }: { label: string }) {
  const { wallet, connect, register, mine, quote } = useStore();
  const [years, setYears] = useState(1);
  const [makePrimary, setMakePrimary] = useState(true);
  const [q, setQ] = useState<Quote | null>(null);
  const [qErr, setQErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { run, pending, error } = useAction();
  const full = mine.length >= config.pricing.maxNamesPerWallet;

  useEffect(() => {
    let live = true;
    setQ(null);
    quote(label, years)
      .then((r) => live && (setQ(r), setQErr(null)))
      .catch((e) => live && setQErr(String(e?.shortMessage ?? e?.message ?? e)));
    return () => {
      live = false;
    };
  }, [label, years, quote, wallet, mine.length]);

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
        <label className="mt-4 flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={makePrimary} onChange={(e) => setMakePrimary(e.target.checked)} className="accent-[var(--brand)]" />
          Make it my primary name
        </label>

        <div className="mt-6">
          {done ? (
            <div className="rounded-xl bg-ok-soft p-4 text-sm text-ok">
              {fullName(label)} is yours{isPreview ? " (preview)" : ""}. <Link href="/dashboard" className="font-semibold underline">Open dashboard</Link>
            </div>
          ) : !wallet ? (
            <button className="btn btn-brand w-full" disabled={pending !== null} onClick={() => run("connect", connect)}>
              Connect wallet to claim
            </button>
          ) : full ? (
            <p className="text-sm text-bad">This wallet already holds {config.pricing.maxNamesPerWallet} names, the maximum.</p>
          ) : (
            <button
              className="btn btn-brand w-full"
              disabled={!q || pending !== null}
              onClick={() => run("register", () => register(label, years, makePrimary)).then((ok) => ok && setDone(true))}
            >
              {pending === "register" ? "Confirm in your wallet…" : q ? `Claim for ${formatNative(q.hype)}` : "Getting price…"}
            </button>
          )}
          <ErrorLine error={error ?? qErr} />
        </div>
      </div>

      <div className="card h-fit p-6 text-sm">
        <p className="font-semibold">Price</p>
        <dl className="mt-3 space-y-2">
          <div className="flex justify-between"><dt className="text-ink-2">{years} year{years > 1 ? "s" : ""}</dt><dd>{q ? formatUsd(q.usd) : "…"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>{q ? formatUsd(q.usd) : "…"}</dd></div>
          <div className="flex justify-between text-ink-3"><dt>In {config.chain.nativeSymbol}</dt><dd className="font-mono">{q ? formatNative(q.hype) : "…"}</dd></div>
        </dl>
        <p className="mt-4 text-xs text-ink-3">
          From a wallet's third name, each new name costs ${config.pricing.extraPerNameAfterTwo} more (included above when it applies). {config.burnShare * 100}% of the fee buys back
          and burns ${config.burnToken}. Plus {config.chain.name} gas.
        </p>
      </div>
    </div>
  );
}

function Profile({ label }: { label: string }) {
  const { find, wallet, extend, setPrimary, primary, updateProfile, claimFees, withdrawFees } = useStore();
  const rec = find(label)!;
  const isOwner = !!wallet && wallet.toLowerCase() === rec.owner.toLowerCase();
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(rec.bio);
  const { run, pending, error } = useAction();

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
                <button
                  className="btn btn-brand !py-1.5"
                  disabled={pending !== null}
                  onClick={() => run("bio", () => updateProfile(label, bio)).then((ok) => ok && setEditing(false))}
                >
                  {pending === "bio" ? "Saving…" : "Save"}
                </button>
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
                  {l.kind === "web" ? l.value : `@${l.value.replace(/^https?:\/\/[^/]+\//, "")}`} <span className="text-ink-3">· {l.kind}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6 text-sm">
          <p className="font-semibold">Details</p>
          <dl className="mt-3 space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-2">Owner</dt>
              <dd className="font-mono">
                {isPreview ? shortAddr(rec.owner) : <a className="hover:underline" href={`${config.chain.explorer}/address/${rec.owner}`} target="_blank" rel="noreferrer">{shortAddr(rec.owner)}</a>}
              </dd>
            </div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Registered</dt><dd>{fmtDate(rec.registeredAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Expires</dt><dd>{fmtDate(rec.expiresAt)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-2">Network</dt><dd>{config.chain.name}</dd></div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            {wallet && (
              <button className="btn btn-ghost !py-1.5" disabled={pending !== null} onClick={() => run("extend", () => extend(label, 1))}>
                {pending === "extend" ? "Extending…" : "Extend 1 year"}
              </button>
            )}
            {isOwner && (
              <button className="btn btn-ghost !py-1.5" disabled={primary === label || pending !== null} onClick={() => run("primary", () => setPrimary(label))}>
                {primary === label ? "Primary name" : pending === "primary" ? "Setting…" : "Set as primary"}
              </button>
            )}
          </div>
          <ErrorLine error={error} />
        </div>
      </div>

      <div className="card h-fit p-6">
        <p className="font-semibold">Token</p>
        {rec.token ? (
          <>
            <p className="mt-3 font-mono text-3xl font-bold text-brand">${rec.token.ticker}</p>
            <p className="mt-1 text-sm text-ink-3">Launched {fmtDate(rec.token.launchedAt)} on {config.launchpad.name}</p>
            {rec.token.marketCapUsd !== undefined && (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-ink-2">Market cap</dt><dd>{rec.token.marketCapUsd ? formatUsd(rec.token.marketCapUsd) : "—"}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-2">24h</dt><dd className={(rec.token.change24h ?? 0) >= 0 ? "text-ok" : "text-bad"}>{(rec.token.change24h ?? 0) >= 0 ? "+" : ""}{(rec.token.change24h ?? 0).toFixed(1)}%</dd></div>
              </dl>
            )}
            {rec.token.address && (
              <a href={`${config.chain.explorer}/token/${rec.token.address}`} target="_blank" rel="noreferrer" className="mt-3 block break-all font-mono text-xs text-ink-3 hover:underline">
                {rec.token.address}
              </a>
            )}
            <a href={config.launchpad.url} target="_blank" rel="noreferrer" className="btn btn-ghost mt-5 w-full">Trade on {config.launchpad.name} ↗</a>
            {isOwner && (
              <div className="mt-4 border-t border-line pt-4 text-sm">
                <p className="text-ink-2">Creator fees collect in this name&apos;s vault and belong to whoever owns the name.</p>
                <div className="mt-3 flex gap-2">
                  <button className="btn btn-ghost flex-1 !py-1.5" disabled={pending !== null} onClick={() => run("claim", () => claimFees(label))}>
                    {pending === "claim" ? "Claiming…" : "Claim fees"}
                  </button>
                  <button className="btn btn-ghost flex-1 !py-1.5" disabled={pending !== null} onClick={() => run("withdraw", () => withdrawFees(label))}>
                    {pending === "withdraw" ? "Withdrawing…" : "Withdraw HYPE"}
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-ink-2">
              No token yet. The owner can launch <span className="font-mono">${tickerOf(label)}</span> on {config.launchpad.name}.
            </p>
            {isOwner && <LaunchForm label={label} />}
          </>
        )}
      </div>
    </div>
  );
}

export function LaunchForm({ label }: { label: string }) {
  const { launch } = useStore();
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [x, setX] = useState("");
  const [website, setWebsite] = useState("");
  const [firstBuy, setFirstBuy] = useState("0");
  const { run, pending, error } = useAction();
  const field = "w-full rounded-xl border border-line-2 bg-card-2 px-3 py-2 text-sm outline-none focus:border-brand";

  return (
    <div className="mt-4 space-y-2">
      <input className={field} placeholder="Image URL (ipfs:// or https://)" value={image} onChange={(e) => setImage(e.target.value)} />
      <textarea className={field} rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
      <input className={field} placeholder="X link (https://x.com/…)" value={x} onChange={(e) => setX(e.target.value)} />
      <input className={field} placeholder="Website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      <label className="block text-xs text-ink-3">
        First buy ({config.chain.nativeSymbol}, optional)
        <input className={`${field} mt-1`} inputMode="decimal" value={firstBuy} onChange={(e) => setFirstBuy(e.target.value.replace(/[^0-9.]/g, ""))} />
      </label>
      <button
        className="btn btn-brand w-full"
        disabled={pending !== null}
        onClick={() => run("launch", () => launch(label, { image, description, x, website, firstBuyHype: Number(firstBuy) || 0 }))}
      >
        {pending === "launch" ? "Confirm in your wallet…" : `Launch $${tickerOf(label)}`}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}
