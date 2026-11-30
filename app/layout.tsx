import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { config, isPreview } from "@/lib/config";

const description = `Claim a .${config.suffix} name on ${config.chain.name}, own it as an NFT, and buy or sell names on the market.`;

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: `MontraID · .${config.suffix} names on ${config.chain.name}`,
  description,
  icons: { icon: "/icon.svg", apple: "/brand/montraid-avatar-x.png" },
  openGraph: {
    type: "website",
    url: config.siteUrl,
    siteName: "MontraID",
    title: "MontraID · Your name on Elysium",
    description,
    images: [{ url: "/brand/montraid-og.png", width: 1200, height: 630, alt: "MontraID" }],
  },
  twitter: {
    card: "summary_large_image",
    site: `@${config.x.handle}`,
    creator: `@${config.x.handle}`,
    title: "MontraID · Your name on Elysium",
    description,
    images: ["/brand/montraid-og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#04181c" },
  ],
};

// Runs before paint so the saved theme applies without a flash.
const themeScript = `try{var t=localStorage.getItem("montraid-theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans">
        <StoreProvider>
          <Header />
          <main className="pt-28 sm:pt-24">{children}</main>
          {isPreview && (
            <div className="fixed bottom-3 left-3 z-30 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-3 shadow-[var(--shadow-sm)]">
              Preview mode · nothing is sent on-chain
            </div>
          )}
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
