// MontraID site configuration.
//
// `contracts: null` runs the site as a preview: search, pricing and every page work
// with sample data, and nothing is sent on-chain. After the contracts are deployed on
// Elysium, fill in their addresses here.

export const config = {
  appName: "MontraID",
  suffix: "montra",
  // Token bought back and burned with half of every name fee. Placeholder until it exists.
  burnToken: "MID",

  chain: {
    name: "Elysium",
    // Elysium testnet. Kinetiq had not published final mainnet details when this was written:
    // verify the mainnet chain ID against Kinetiq's own announcement before switching.
    chainId: 99801,
    nativeSymbol: "HYPE",
    explorer: "https://elysium.kinetiq.xyz/testnet-explorer",
  },

  launchpad: {
    name: "Montra",
    // Montra's page in the Elysium ecosystem directory. Replace with the launchpad's own app URL.
    url: "https://elysium.kinetiq.xyz/ecosystem/montra",
  },

  pricing: {
    // Yearly price in USD by name length (characters). Paid in HYPE at the live price.
    byLength: { 3: 50, 4: 15, 5: 5 } as Record<number, number>,
    default: 1,
    // From the third name in one wallet, each new name costs this much more.
    extraPerNameAfterTwo: 100,
    maxNamesPerWallet: 5,
    // Used in preview mode only. With contracts set, the price comes from an oracle.
    previewHypeUsd: 36.4,
  },

  burnShare: 0.5,
  burnAddress: "0x000000000000000000000000000000000000dEaD",

  contracts: null as null | {
    registrar: string;
    controller: string;
    resolver: string;
    reverseRegistrar: string;
    launchpad: string;
    burner: string;
    splitter: string;
  },
};

export const isPreview = config.contracts === null;
