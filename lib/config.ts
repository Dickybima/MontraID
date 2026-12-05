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
  // Token ticker. Bought back and burned with protocol fees.
  burnToken: "MONID",
  // Official $MONID token on Elysium: "Montra ID" / MONID, launched on Montra in block 17747148. Set to
  // null to show "launching soon" instead of a CA. Earlier launches ($MID 0xf1dC…ce28 and 0x1581…6F70,
  // $ID 0xE089…dc5De) are NOT official.
  midToken: "0xDbb5555cC1dC7026A63396bE0edB49c099A1D75E" as `0x${string}` | null,
  midLaunchBlock: 17747148,
  // The launch wallet, used only to label its burns as "deployer" on /burn (no address shown).
  midDeployer: "0xce3c765d1b51a1bdd35045e3339aa55a7fbbf5ee",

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
