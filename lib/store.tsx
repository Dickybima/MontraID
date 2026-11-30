"use client";

// App state behind one interface with two backends:
//  - preview (config.contracts === null): sample names, a pretend wallet, changes kept in this browser
//  - on-chain: names read from the MontraID contracts on Elysium, actions sent from the user's wallet

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Address, EIP1193Provider } from "viem";
import { SAMPLE_NAMES, SAMPLE_STATS, PREVIEW_WALLET, type NameRecord } from "./sample";
import { priceUsd, tickerOf, usdToNative } from "./names";
import { isPreview } from "./config";
import * as chain from "./chain";
import { usePrivy, useWallets, type ConnectedWallet } from "@privy-io/react-auth";
import { MontraPrivyProvider } from "./privy";

export type Quote = { usd: number; hype: number };
export type LaunchOptions = { image: string; description: string; x: string; website: string; firstBuyHype: number };

type Store = {
  wallet: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  loading: boolean;
  error: string | null;
  names: NameRecord[];
  find: (label: string) => NameRecord | undefined;
  mine: NameRecord[];
  primary: string | null;
  stats: { burned: number; spent: number } | null;
  quote: (label: string, years: number) => Promise<Quote>;
  register: (label: string, years: number, makePrimary: boolean) => Promise<void>;
  extend: (label: string, years: number) => Promise<void>;
  setPrimary: (label: string) => Promise<void>;
  updateProfile: (label: string, bio: string) => Promise<void>;
  launch: (label: string, o: LaunchOptions) => Promise<void>;
  claimFees: (label: string) => Promise<void>;
  withdrawFees: (label: string) => Promise<void>;
  /** Buy/sell names. False until the NameMarket contract is configured. */
  marketEnabled: boolean;
  sales: { label: string; price: number; buyer: string; seller: string }[];
  listForSale: (label: string, priceHype: string) => Promise<void>;
  cancelListing: (label: string) => Promise<void>;
  buyName: (label: string) => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return isPreview ? (
    <PreviewStore>{children}</PreviewStore>
  ) : (
    <MontraPrivyProvider>
      <ChainStore>{children}</ChainStore>
    </MontraPrivyProvider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}

function addYears(iso: string, years: number) {
  const d = new Date(iso);
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
}

/** Turns wallet/viem errors into one readable line. */
export function errorText(e: unknown): string {
  const any = e as { shortMessage?: string; message?: string };
  return (any?.shortMessage ?? any?.message ?? String(e)).split("\n")[0];
}

// ------------------------------------------------------------------- preview

const KEY = "montraid-preview";
type Saved = { wallet: string | null; added: NameRecord[]; overrides: Record<string, Partial<NameRecord>>; primary: string | null };
const EMPTY: Saved = { wallet: null, added: [], overrides: {}, primary: null };

function PreviewStore({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
  }, [s, ready]);

  const names = useMemo(() => [...SAMPLE_NAMES, ...s.added].map((n) => ({ ...n, ...s.overrides[n.label] })), [s.added, s.overrides]);
  const find = useCallback((label: string) => names.find((n) => n.label === label), [names]);
  const mine = useMemo(() => (s.wallet ? names.filter((n) => n.owner.toLowerCase() === s.wallet!.toLowerCase()) : []), [names, s.wallet]);
  const owned = mine.length;
  const quote = useCallback(async (label: string, years: number) => {
    const usd = priceUsd(label, years, owned);
    return { usd, hype: usdToNative(usd) };
  }, [owned]);
  const patch = (label: string, p: Partial<NameRecord>) =>
    setS((x) => ({ ...x, overrides: { ...x.overrides, [label]: { ...x.overrides[label], ...p } } }));

  const value: Store = {
    wallet: s.wallet,
    connect: async () => setS((x) => ({ ...x, wallet: PREVIEW_WALLET })),
    disconnect: () => setS((x) => ({ ...x, wallet: null })),
    loading: !ready,
    error: null,
    names,
    find,
    mine,
    primary: s.primary ?? mine[0]?.label ?? null,
    stats: { burned: SAMPLE_STATS.burned, spent: SAMPLE_STATS.burnedNative },
    quote,
    register: async (label, years, makePrimary) => {
      if (!s.wallet || find(label)) throw new Error("Not available");
      const today = new Date().toISOString().slice(0, 10);
      setS((x) => ({
        ...x,
        primary: makePrimary ? label : x.primary,
        added: [...x.added, { label, owner: x.wallet!, registeredAt: today, expiresAt: addYears(today, years), bio: "", links: [] }],
      }));
    },
    extend: async (label, years) => {
      const n = find(label);
      if (n) patch(label, { expiresAt: addYears(n.expiresAt, years) });
    },
    setPrimary: async (label) => setS((x) => ({ ...x, primary: label })),
    updateProfile: async (label, bio) => patch(label, { bio }),
    launch: async (label) => {
      const n = find(label);
      if (!n || n.token) return;
      patch(label, { token: { ticker: tickerOf(label), launchedAt: new Date().toISOString().slice(0, 10) } });
    },
    claimFees: async () => {},
    withdrawFees: async () => {},
    marketEnabled: true,
    sales: [],
    listForSale: async (label, priceHype) => {
      const price = Number(priceHype);
      if (!(price > 0)) throw new Error("Enter a price above 0");
      patch(label, { listing: { price, seller: s.wallet! } });
    },
    cancelListing: async (label) => patch(label, { listing: undefined }),
    buyName: async (label) => {
      if (!s.wallet) throw new Error("Connect a wallet first");
      patch(label, { owner: s.wallet, listing: undefined, bio: "", links: [] });
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ------------------------------------------------------------------ on-chain

function ChainStore({ children }: { children: React.ReactNode }) {
  const [wallet, setWallet] = useState<Address | null>(null);
  const [names, setNames] = useState<NameRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [primary, setPrimaryState] = useState<string | null>(null);
  const [stats, setStats] = useState<Store["stats"]>(null);
  const [sales, setSales] = useState<Store["sales"]>([]);
  const { ready, authenticated, login, logout, connectWallet } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();
  const waiting = useRef<(() => void) | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [n, st, m] = await Promise.all([chain.loadNames(), chain.burnStats(), chain.loadMarket()]);
      for (const rec of n) {
        const l = rec.id ? m.listings.get(rec.id) : undefined;
        if (l && l.seller.toLowerCase() === rec.owner.toLowerCase()) rec.listing = { price: l.price, seller: l.seller };
      }
      setNames(n);
      setStats(st);
      setSales(
        m.sales.flatMap((x) => {
          const rec = n.find((r) => r.id === x.id);
          return rec ? [{ label: rec.label, price: x.price, buyer: x.buyer, seller: x.seller }] : [];
        }),
      );
      setError(null);
      return n;
    } catch (e) {
      setError(errorText(e));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // The active wallet is the first one Privy lists (the most recently connected), once logged in.
  // An external wallet is preferred over the embedded one when both exist.
  const active: ConnectedWallet | undefined = authenticated
    ? (wallets.find((w) => w.walletClientType !== "privy") ?? wallets[0])
    : undefined;

  useEffect(() => {
    let live = true;
    if (!ready || !walletsReady) return;
    if (!active) {
      chain.disconnectWallet();
      setWallet(null);
      return;
    }
    active
      .getEthereumProvider()
      .then((provider) => chain.resumeWallet(provider as unknown as EIP1193Provider))
      .then((a) => {
        if (!live) return;
        setWallet((a ?? (active.address as Address)) as Address);
        waiting.current?.();
        waiting.current = null;
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ready, walletsReady, active?.address, active]);

  useEffect(() => {
    if (!wallet) return setPrimaryState(null);
    chain.primaryLabel(wallet, names).then(setPrimaryState).catch(() => {});
  }, [wallet, names]);

  const find = useCallback((label: string) => names.find((n) => n.label === label), [names]);
  const mine = useMemo(() => (wallet ? names.filter((n) => n.owner.toLowerCase() === wallet.toLowerCase()) : []), [names, wallet]);

  const quote = useCallback(async (label: string, years: number) => {
    const q = await chain.quote(label, years, wallet ?? undefined);
    return { usd: q.usd, hype: Number(q.hype) / 1e18 };
  }, [wallet]);

  const need = () => {
    if (!wallet) throw new Error("Connect a wallet first");
    return wallet;
  };
  const idOf = (label: string) => {
    const id = find(label)?.id;
    if (!id) throw new Error("Unknown name");
    return id;
  };
  const after = async (p: Promise<unknown>) => {
    await p;
    await refresh();
  };

  const value: Store = {
    wallet,
    // Opens Privy: login when logged out, or "connect a wallet" when logged in without one.
    // Resolves once a wallet is active (or right away; the UI updates when it connects).
    connect: () =>
      new Promise<void>((resolve) => {
        waiting.current = resolve;
        if (!authenticated) login();
        else if (!active) connectWallet();
        else resolve();
        // Don't leave a button spinning if the user closes the Privy window.
        setTimeout(() => {
          if (waiting.current === resolve) {
            waiting.current = null;
            resolve();
          }
        }, 1500);
      }),
    disconnect: () => {
      chain.disconnectWallet();
      setWallet(null);
      logout().catch(() => {});
    },
    loading,
    error,
    names,
    find,
    mine,
    primary,
    stats,
    quote,
    register: (label, years, makePrimary) => after(chain.register(need(), label, years, makePrimary)),
    extend: (label, years) => after(chain.renew(need(), label, years)),
    setPrimary: (label) => after(chain.setPrimary(need(), idOf(label))),
    updateProfile: (label, bio) => after(chain.setBio(need(), idOf(label), bio)),
    launch: (label, o) =>
      after(chain.launch(need(), label, { ...o, firstBuyHype: BigInt(Math.round(o.firstBuyHype * 1e6)) * 10n ** 12n })),
    claimFees: (label) => after(chain.claimFees(need(), idOf(label))),
    withdrawFees: (label) => after(chain.withdrawVaultHype(need(), idOf(label))),
    marketEnabled: chain.marketEnabled(),
    sales,
    listForSale: (label, priceHype) => after(chain.listName(need(), idOf(label), priceHype)),
    cancelListing: (label) => after(chain.cancelListing(need(), idOf(label))),
    buyName: (label) => after(chain.buyName(need(), idOf(label))),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
