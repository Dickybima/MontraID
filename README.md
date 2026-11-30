# MontraID

`.montra` names on **Elysium**: claim a readable name, own it as an NFT, and launch its ticker on **Montra**.
Half of every name fee buys back and burns `$MID`.

This repository currently holds the **frontend preview**. `lib/config.ts` has `contracts: null`, so search,
pricing and every page work with sample data, and nothing is sent on-chain.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Hero search, features, profiles, how it works, FAQ |
| `/<name>.montra` | Profile of a registered name, or the claim form if it is free |
| `/explore` | Every name and token, with filters and sorting |
| `/launch` | Launch a ticker from a name you own |
| `/burn` | Buyback & burn analytics |
| `/dashboard` | Your names: extend, set primary |

Press `Ctrl K` anywhere to search.

## Run

```bash
npm install
npm run dev
```

## Configure

Everything specific to the deployment is in `lib/config.ts`: suffix, chain (Elysium testnet `99801`, gas in HYPE),
launchpad link, prices, the burn token ticker and contract addresses. Sample names live in `lib/sample.ts`,
and the preview wallet and state are in `lib/store.tsx`.

## Next steps

1. Contracts on Elysium: registrar (ERC-721), controller (pricing + oracle), resolver, reverse registrar,
   fee splitter, buyback-burner, launchpad adapter for Montra.
2. Replace `lib/store.tsx` with wagmi/viem reads and writes against those contracts.
3. Confirm the Elysium mainnet chain ID and Montra's launch interface before going live.
