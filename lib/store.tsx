"use client";

// Preview-mode state: a pretend wallet plus names registered in this browser.
// When contracts are configured, swap this for wagmi/viem reads and writes.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SAMPLE_NAMES, PREVIEW_WALLET, type NameRecord } from "./sample";
import { tickerOf } from "./names";

type Store = {
  wallet: string | null;
  connect: () => void;
  disconnect: () => void;
  names: NameRecord[];
  find: (label: string) => NameRecord | undefined;
  mine: NameRecord[];
  primary: string | null;
  setPrimary: (label: string) => void;
  register: (label: string, years: number) => void;
  extend: (label: string, years: number) => void;
  launch: (label: string) => void;
  updateProfile: (label: string, bio: string) => void;
};

const Ctx = createContext<Store | null>(null);
const KEY = "montraid-preview";

type Saved = { wallet: string | null; added: NameRecord[]; overrides: Record<string, Partial<NameRecord>>; primary: string | null };

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { wallet: null, added: [], overrides: {}, primary: null };
}

function addYears(iso: string, years: number) {
  const d = new Date(iso);
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Saved>({ wallet: null, added: [], overrides: {}, primary: null });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setS(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
  }, [s, ready]);

  const names = useMemo(
    () => [...SAMPLE_NAMES, ...s.added].map((n) => ({ ...n, ...s.overrides[n.label] })),
    [s.added, s.overrides],
  );

  const find = useCallback((label: string) => names.find((n) => n.label === label), [names]);
  const mine = useMemo(
    () => (s.wallet ? names.filter((n) => n.owner.toLowerCase() === s.wallet!.toLowerCase()) : []),
    [names, s.wallet],
  );

  const patch = (label: string, p: Partial<NameRecord>) =>
    setS((x) => ({ ...x, overrides: { ...x.overrides, [label]: { ...x.overrides[label], ...p } } }));

  const value: Store = {
    wallet: s.wallet,
    connect: () => setS((x) => ({ ...x, wallet: PREVIEW_WALLET })),
    disconnect: () => setS((x) => ({ ...x, wallet: null })),
    names,
    find,
    mine,
    primary: s.primary ?? mine[0]?.label ?? null,
    setPrimary: (label) => setS((x) => ({ ...x, primary: label })),
    register: (label, years) => {
      if (!s.wallet || find(label)) return;
      const today = new Date().toISOString().slice(0, 10);
      setS((x) => ({
        ...x,
        added: [...x.added, { label, owner: x.wallet!, registeredAt: today, expiresAt: addYears(today, years), bio: "", links: [] }],
      }));
    },
    extend: (label, years) => {
      const n = find(label);
      if (n) patch(label, { expiresAt: addYears(n.expiresAt, years) });
    },
    launch: (label) => {
      const n = find(label);
      if (!n || n.token) return;
      patch(label, {
        token: { ticker: tickerOf(label), launchedAt: new Date().toISOString().slice(0, 10), marketCapUsd: 0, change24h: 0 },
      });
    },
    updateProfile: (label, bio) => patch(label, { bio }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}
