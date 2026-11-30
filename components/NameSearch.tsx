"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { config } from "@/lib/config";
import { useStore } from "@/lib/store";
import { formatNative, formatUsd, fullName, isAddress, normalize, shortAddr, usdToNative, validate, yearlyUsd } from "@/lib/names";
import { Avatar } from "./Avatar";

export function NameSearch({ autoFocus, onPick, large }: { autoFocus?: boolean; onPick?: () => void; large?: boolean }) {
  const [q, setQ] = useState("");
  const { find, names } = useStore();
  const router = useRouter();

  const raw = q.trim();
  const addr = isAddress(raw);
  const label = normalize(raw);
  const valid = validate(label);
  const taken = valid.ok ? find(label) : undefined;
  const owned = addr ? names.filter((n) => n.owner.toLowerCase() === raw.toLowerCase()) : [];

  const go = () => {
    if (!raw || addr || !valid.ok) return;
    onPick?.();
    router.push(`/${fullName(label)}`);
  };

  return (
    <div className="w-full">
      <div
        className={`flex items-center gap-2 rounded-2xl border border-line-2 bg-card shadow-[var(--shadow)] focus-within:border-brand ${
          large ? "p-2 pl-5" : "p-1.5 pl-4"
        }`}
      >
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go()}
          placeholder="Search a name or paste an address"
          spellCheck={false}
          autoCapitalize="off"
          aria-label="Search names"
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-3 ${large ? "text-lg" : "text-base"}`}
        />
        {!addr && raw && <span className="hidden font-mono text-ink-3 sm:inline">.{config.suffix}</span>}
        <button className="btn btn-brand" onClick={go} disabled={!raw || addr || !valid.ok}>
          Search
        </button>
      </div>

      {raw && (
        <div className="fade-up mt-3 text-left">
          {addr ? (
            <div className="card p-4">
              <p className="text-sm text-ink-3">Names owned by {shortAddr(raw)}</p>
              {owned.length === 0 ? (
                <p className="mt-2 text-sm">No .{config.suffix} names yet.</p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {owned.map((n) => (
                    <li key={n.label}>
                      <Link onClick={onPick} href={`/${fullName(n.label)}`} className="btn btn-ghost !py-1.5">
                        <Avatar label={n.label} size={20} /> {fullName(n.label)}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : !valid.ok ? (
            <div className="card flex items-center justify-between gap-3 p-4 text-sm">
              <span className="font-mono">{fullName(label || "…")}</span>
              <span className="text-bad">{valid.reason}</span>
            </div>
          ) : (
            <Link
              onClick={onPick}
              href={`/${fullName(label)}`}
              className="card flex items-center gap-3 p-3 transition hover:border-brand"
            >
              <Avatar label={label} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{fullName(label)}</p>
                <p className="text-sm text-ink-3">
                  {taken
                    ? `Owned by ${shortAddr(taken.owner)}${taken.listing ? ` · for sale ${formatNative(taken.listing.price)}` : ""}`
                    : `${formatUsd(yearlyUsd(label))} / year · ${formatNative(usdToNative(yearlyUsd(label)))}`}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  taken ? "bg-bg-sunk text-ink-2" : "bg-ok-soft text-ok"
                }`}
              >
                {taken ? "taken" : "available"}
              </span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
