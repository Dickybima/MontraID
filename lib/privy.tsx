"use client";

// Privy login (wallets + email with an embedded wallet) for the on-chain site.

import { PrivyProvider } from "@privy-io/react-auth";
import { config } from "./config";
import { elysium } from "./chain";

export function MontraPrivyProvider({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={config.privyAppId}
      config={{
        loginMethods: ["wallet", "email"],
        appearance: {
          theme: "dark",
          accentColor: "#34b7dd",
          logo: "/brand/montraid-wordmark-transparent.png",
          landingHeader: "Connect to MontraID",
          loginMessage: "Claim, use and trade .montra names on Elysium.",
          showWalletLoginFirst: true,
          walletList: ["detected_ethereum_wallets", "okx_wallet", "metamask", "rabby_wallet", "coinbase_wallet", "wallet_connect"],
        },
        // Email users get a wallet made for them; wallet users keep their own.
        embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
        defaultChain: elysium,
        supportedChains: [elysium],
      }}
    >
      {children}
    </PrivyProvider>
  );
}
