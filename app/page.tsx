"use client";

import Link from "next/link";
import { NameSearch } from "@/components/NameSearch";
import { Avatar } from "@/components/Avatar";
import { useStore } from "@/lib/store";
import { config } from "@/lib/config";
import { SAMPLE_STATS } from "@/lib/sample";
import { formatNative, formatUsd, fullName, usdToNative, yearlyUsd } from "@/lib/names";

const S = config.suffix;
const T = config.burnToken;
const N = config.chain.nativeSymbol;

const FAQ = [
  {
    q: `What is a .${S} name?`,
    a: `A readable name on ${config.chain.name}, like gm.${S}, owned as an NFT. It points to your wallet and carries a profile: avatar, bio, links and the token launched from it.`,
  },
  {
    q: "How much does a name cost?",
    a: `Names are priced per year in USD and paid in ${N} at the live price. Short names cost more: 3 characters ${formatUsd(config.pricing.byLength[3])}, 4 characters ${formatUsd(config.pricing.byLength[4])}, 5 characters ${formatUsd(config.pricing.byLength[5])}, 6 or more ${formatUsd(config.pricing.default)}. A wallet's first two names cost just that; from the third, each new one costs ${formatUsd(config.pricing.extraPerNameAfterTwo)} more, up to ${config.pricing.maxNamesPerWallet} names. The exact ${N} amount is shown before you sign.`,
  },
  {
    q: "Where do the fees go?",
    a: `A splitter contract sends half of every name fee to the team and half to a buyback contract. The buyback contract has no withdraw function: ${N} can only leave it as a swap into $${T}, which goes straight to the burn address in the same transaction.`,
  },
  {
    q: "Can I launch a token from my name?",
    a: `Yes. The owner of a name can launch its ticker on ${config.launchpad.name}, and the ticker is the name: gm.${S} launches $GM. One token per name, and its creator fees go to whoever owns the name.`,
  },
  {
    q: "What is a primary name?",
    a: "The name apps show for your address. You can own several names but only one is primary. Set it when you register or later from your dashboard.",
  },
  {
    q: "How do I keep my name?",
    a: "Extend it before it expires, from its profile or your dashboard. The extra years are added to the current expiry date.",
  },
];

function Eyebrow({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-brand">
      <span className="rounded bg-brand-soft px-1.5 py-0.5 text-brand-ink">{n}</span> {children}
    </p>
  );
}

export default function Home() {
  const { names } = useStore();
  const withToken = names.filter((n) => n.token);
  const chips = names.slice(0, 12);

  return (
    <div>
      {/* Hero */}
      <section className="dots relative overflow-hidden">
        <div className="mx-auto max-w-3xl px-5 pb-20 pt-16 text-center sm:pt-24">
          <p className="fade-up mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-2">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" /> Live on {config.chain.name} · tickers on {config.launchpad.name}
          </p>
          <h1 className="fade-up text-4xl font-bold tracking-tight sm:text-6xl">
            Your name on {config.chain.name}.
            <br />
            <span className="text-brand">Your ticker on {config.launchpad.name}.</span>
          </h1>
          <p className="fade-up mx-auto mt-5 max-w-xl text-lg text-ink-2">
            Claim a <span className="font-mono">.{S}</span> name, own it as an NFT, and launch its token when you&apos;re ready.
          </p>
          <div className="fade-up mx-auto mt-8 max-w-xl">
            <NameSearch large />
            <p className="mt-3 text-sm text-ink-3">Type to check if a name is free. Paste an address to see its names.</p>
          </div>
        </div>

        <div className="relative overflow-hidden border-y border-line bg-card-2 py-3">
          <div className="marquee flex w-max gap-3">
            {[...chips, ...chips].map((n, i) => (
              <Link
                key={i}
                href={`/${fullName(n.label)}`}
                className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-3 text-sm hover:border-brand"
              >
                <Avatar label={n.label} size={22} />
                <span className="font-medium">{n.label}</span>
                <span className="text-ink-3">.{S}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Feature: one name, one ticker */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
        <div>
          <Eyebrow n="01">Name → token</Eyebrow>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">One name, one ticker.</h2>
          <p className="mt-4 max-w-md text-ink-2">
            Your .{S} name lives in your wallet as an NFT. When you want, launch its ticker on {config.launchpad.name} straight from
            the name: <span className="font-mono">gm.{S}</span> launches <span className="font-mono">$GM</span>. Creator fees follow
            whoever holds the name.
          </p>
        </div>
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-card-2 p-3">
            <Avatar label="gm" size={40} />
            <div className="flex-1">
              <p className="font-semibold">gm.{S}</p>
              <p className="text-xs text-ink-3">NFT · primary name</p>
            </div>
            <span className="text-ink-3">→</span>
            <span className="rounded-lg bg-brand-soft px-2.5 py-1 font-mono font-semibold text-brand-ink">$GM</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-line p-3 text-sm">
            <span className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-ok" /> $GM launched from gm.{S}</span>
            <a href={config.launchpad.url} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">
              Trade on {config.launchpad.name} ↗
            </a>
          </div>
        </div>
      </section>

      {/* Feature: buyback & burn */}
      <section className="border-y border-line bg-card-2">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
          <div className="card order-2 p-5 md:order-1">
            {(() => {
              const fee = usdToNative(yearlyUsd("satoshi"));
              const rows = [
                ["Name fee", formatNative(fee)],
                ["Burn share", `${config.burnShare * 100}%`],
                ["Swap", `${N} → $${T}`],
                ["Sent to", `${config.burnAddress.slice(0, 8)}…dEaD`],
              ];
              return (
                <ol className="space-y-2">
                  {rows.map(([k, v], i) => (
                    <li key={k} className="flex items-center gap-3 rounded-xl border border-line bg-card p-3 text-sm">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-bg-sunk font-mono text-xs">{i + 1}</span>
                      <span className="flex-1 text-ink-2">{k}</span>
                      <span className="font-mono font-medium">{v}</span>
                    </li>
                  ))}
                </ol>
              );
            })()}
          </div>
          <div className="order-1 md:order-2">
            <Eyebrow n="02">Buyback & burn</Eyebrow>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Half of every fee burns ${T}.</h2>
            <p className="mt-4 max-w-md text-ink-2">
              Name fees are split by contract: 50% buys ${T} on the open market and sends it to the burn address, 50% funds the team.
              The split is fixed onchain and anyone can check it.
            </p>
            <Link href="/burn" className="btn btn-ghost mt-6">See the burn →</Link>
          </div>
        </div>
      </section>

      {/* Feature: pay by name */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
        <div>
          <Eyebrow n="03">Payments</Eyebrow>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Get paid by name, not by hex.</h2>
          <p className="mt-4 max-w-md text-ink-2">
            Your name resolves to your wallet, so friends can send to <span className="font-mono">budi.{S}</span> instead of copying 42
            characters and hoping they got them right.
          </p>
        </div>
        <div className="card space-y-3 p-5 text-sm">
          <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-bg-sunk px-4 py-2.5">Send me your address, I owe you for lunch</p>
          <p className="ml-auto max-w-[80%] break-all rounded-2xl rounded-br-sm bg-brand-soft px-4 py-2.5 font-mono text-brand-ink">
            0x90F7c3bA1e2D3f4C5b6A7e8D9f0A1b2C3d4E5f60
          </p>
          <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-bg-sunk px-4 py-2.5">…can you just say it slower 😵</p>
          <p className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 font-semibold text-white dark:text-[#04130f]">
            budi.{S} 😌
          </p>
        </div>
      </section>

      {/* Profiles */}
      <section className="border-y border-line bg-card-2">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Eyebrow n="04">Profiles</Eyebrow>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">A profile that follows your name.</h2>
          <p className="mt-4 max-w-xl text-ink-2">
            Every .{S} name gets its own avatar, a bio, links and the token it launched. Same name, same face, in every app that reads it.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {names.slice(0, 6).map((n) => (
              <Link key={n.label} href={`/${fullName(n.label)}`} className="card block p-5 transition hover:-translate-y-0.5 hover:border-brand">
                <div className="flex items-center gap-3">
                  <Avatar label={n.label} size={44} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{fullName(n.label)}</p>
                    <p className="text-xs text-ink-3">Since {new Date(n.registeredAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                  </div>
                  {n.token && <span className="ml-auto rounded-md bg-brand-soft px-2 py-0.5 font-mono text-xs font-semibold text-brand-ink">${n.token.ticker}</span>}
                </div>
                <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-ink-2">{n.bio || "No bio yet."}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">From search to ticker in three steps</h2>
        <p className="mt-3 text-center text-ink-2">All onchain, on {config.chain.name}. No sign-ups, no forms, no waitlist.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { t: "Search", d: "Check any name instantly. 3 to 63 characters: a-z, 0-9 and hyphens.", tag: <span className="rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok">montra.{S} · available</span> },
            { t: "Claim", d: `Pay in ${N} at the live price. The name lands in your wallet as an NFT and can be your primary name.`, tag: <span className="font-mono text-sm">{formatUsd(config.pricing.default)} / year</span> },
            { t: "Launch", d: `Launch the name's ticker on ${config.launchpad.name}. Its creator fees go to whoever owns the name.`, tag: <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-sm font-semibold text-brand-ink">$MONTRA</span> },
          ].map((s, i) => (
            <div key={s.t} className="card p-6">
              <p className="font-mono text-sm text-ink-3">0{i + 1}</p>
              <h3 className="mt-2 text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 min-h-[3rem] text-sm text-ink-2">{s.d}</p>
              <div className="mt-5">{s.tag}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Stats + CTA */}
      <section className="mx-auto max-w-6xl px-5">
        <div className="card dots flex flex-col items-center gap-6 p-10 text-center">
          <p className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            The naming layer for {config.launchpad.name} tokens: <span className="text-brand">{names.length} names</span>,{" "}
            <span className="text-brand">{withToken.length} tokens launched</span> and{" "}
            <span className="text-brand">{SAMPLE_STATS.burned.toLocaleString("en-US")} ${T}</span> burned.
          </p>
          <button className="btn btn-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Find yours
          </button>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-28 px-5 pt-24">
        <h2 className="text-center text-3xl font-bold tracking-tight">Frequently asked questions</h2>
        <div className="mt-8 space-y-2">
          {FAQ.map((f) => (
            <details key={f.q} className="card group p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-medium">
                {f.q}
                <span className="text-ink-3 transition group-open:rotate-45">+</span>
              </summary>
              <p className="px-5 pb-5 text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
