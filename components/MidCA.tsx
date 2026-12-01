"use client";

import { useState } from "react";
import { config } from "@/lib/config";

/** The official $MID contract address with a copy button and an explorer link. */
export function MidCA({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const ca = config.midToken;
  if (!ca) {
    return (
      <div className={`inline-flex items-center gap-2 rounded-xl border border-line bg-card ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        <span className="font-semibold">${config.burnToken}</span>
        <span className="text-ink-2">relaunching soon · official CA only on @{config.x.handle}</span>
      </div>
    );
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ca);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className={`inline-flex max-w-full items-center gap-2 rounded-xl border border-line bg-card ${compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-sm"}`}>
      <span className="shrink-0 font-semibold">${config.burnToken} CA</span>
      <a
        href={`${config.chain.explorer}/token/${ca}`}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 truncate font-mono text-ink-2 hover:text-ink hover:underline"
        title={ca}
      >
        {compact ? `${ca.slice(0, 8)}…${ca.slice(-6)}` : ca}
      </a>
      <button onClick={copy} className="shrink-0 rounded-md bg-bg-sunk px-2 py-0.5 font-medium text-ink-2 hover:text-ink" aria-label="Copy contract address">
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </div>
  );
}
