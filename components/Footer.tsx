import Link from "next/link";
import { Logo } from "./Logo";
import { config } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-ink-3">
            .{config.suffix} names on {config.chain.name}, paid in {config.chain.nativeSymbol} and owned as NFTs.
            Buy and sell them on the market. An independent project, not affiliated with Kinetiq or
            Elysium. Nothing here is financial advice.
          </p>
        </div>
        <nav className="space-y-2 text-sm">
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-3">App</p>
          <Link className="block text-ink-2 hover:text-ink" href="/">Search</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/explore">Explore</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/market">Market</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/burn">Analytics</Link>
        </nav>
        <nav className="space-y-2 text-sm">
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-3">Account</p>
          <Link className="block text-ink-2 hover:text-ink" href="/dashboard">My names</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/#faq">FAQ</Link>
        </nav>
      </div>
    </footer>
  );
}
