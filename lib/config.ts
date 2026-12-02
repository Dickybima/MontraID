// MontraID site configuration.
//
// `contracts: null` runs the site as a preview: search, pricing and every page work with sample
// data, and nothing is sent on-chain. After `npm run deploy` in /contracts, either paste the
// addresses from contracts/deployments/elysium.json into `deployed` below, or pass that file's
// contents in the NEXT_PUBLIC_MONTRAID_CONTRACTS environment variable at build time.

export type Contracts = {
  registrar: `0x${string}`;
  resolver: `0x${string}`;
  controller: `0x${string}`;
  priceSource: `0x${string}`;
  splitter: `0x${string}`;
  burner: `0x${string}`;
  launchpad?: `0x${string}`;
  /** NameMarket (buy/sell names). Optional: the market page says coming soon until it's set. */
  market?: `0x${string}`;
  deployBlock: number;
};

// Written by the deploy script (contracts/scripts/deploy.ts) and the "Deploy contracts" GitHub
// workflow. `null` until the contracts are on Elysium.
import deployment from "./deployment.json";
const deployed = deployment as Contracts | null;

const fromEnv = process.env.NEXT_PUBLIC_MONTRAID_CONTRACTS
  ? (JSON.parse(process.env.NEXT_PUBLIC_MONTRAID_CONTRACTS) as Contracts)
  : null;

export const config = {
  appName: "MontraID",
  // Canonical host: montraid.com redirects here, and link-preview crawlers (X) do not follow redirects for images.
  siteUrl: "https://www.montraid.com",
  // Privy app id (public, safe to ship). Allowed origins are set in the Privy dashboard.
  privyAppId: process.env.NEXT_PUBLIC_PRIVY_APP_ID || "cmx3ed25z03a70gk0ks7k7uj8",
  x: { handle: "MontraID_", url: "https://x.com/MontraID_" },
  suffix: "montra",
  // Token bought back and burned with half of every name fee. Placeholder ticker until it launches.
  // Token ticker. Bought back and burned with protocol fees.
  burnToken: "ID",
  // Official $ID token on Elysium: "MontraID" / ID, launched on Montra in block 15250987. Set to null to
  // show "launching soon" instead of a CA. Earlier $MID launches (0xf1dC…ce28, 0x1581…6F70) are NOT official.
  midToken: "0xE0897F189CF741c0355b2293E4ceDcf4fd1dc5De" as `0x${string}` | null,
  midLaunchBlock: 15250987,
  // Used only to label burns as "$ID deployer" on /burn instead of showing an address.
  midDeployer: "0xcd4168574b8797867c8a0239b6a1db254e377322",

  chain: {
    name: "Elysium",
    chainId: 99901, // Elysium mainnet (Kinetiq), settles to HyperEVM
    nativeSymbol: "HYPE",
    // Public RPC is shared and rate-limited: put a provider endpoint first for production.
    rpc: process.env.NEXT_PUBLIC_ELYSIUM_RPC ? [process.env.NEXT_PUBLIC_ELYSIUM_RPC] : ["https://rpc.elysium.kinetiq.xyz"],
    explorer: "https://elysium.kinetiq.xyz/explorer",
  },

  launchpad: {
    name: "Montra",
    // Montra's page in the Elysium ecosystem directory. Replace with the launchpad's own app URL.
    url: "https://elysium.kinetiq.xyz/ecosystem/montra",
  },

  pricing: {
    // Yearly price in USD by name length. Mirrors MontraController's defaults (used in preview).
    byLength: { 3: 5, 4: 3, 5: 1 } as Record<number, number>,
    default: 0, // 6+ characters are free (set on-chain with setYearlyPrices)
    extraPerNameAfterTwo: 100,
    maxNamesPerWallet: 5,
    previewHypeUsd: 36.4,
  },

  burnShare: 0.5,
  burnAddress: "0x000000000000000000000000000000000000dEaD",

  contracts: fromEnv ?? deployed,
};

export const isPreview = config.contracts === null;
