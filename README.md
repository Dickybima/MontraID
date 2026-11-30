# MontraID

`.montra` names on **Elysium mainnet** (chain 99901, gas in HYPE): claim a readable name, own it as an NFT, and
launch its ticker on **Montra**. Half of every name fee buys back and burns `$MID`.

- `/` web app (Next.js 16, Tailwind 4, viem)
- `/contracts` Solidity contracts, tests and deploy scripts ([contracts/README.md](contracts/README.md))

## Web app

| Route | What it does |
| --- | --- |
| `/` | Hero search, features, profiles, how it works, FAQ |
| `/<name>.montra` | Profile (bio, links, token, creator fees) or the claim form if the name is free |
| `/explore` | Every name and token, with filters and sorting |
| `/launch` | Your names and their tickers |
| `/burn` | Buyback & burn figures |
| `/dashboard` | Your names: extend, set primary |

Press `Ctrl K` anywhere to search.

```bash
npm install
npm run dev
```

### Preview vs on-chain

With no contract addresses the site runs as a **preview** on sample data, and nothing is sent on-chain.
After deploying the contracts, give the site their addresses in either of two ways:

- paste `contracts/deployments/elysium.json` into `deployed` in `lib/config.ts`, or
- build with `NEXT_PUBLIC_MONTRAID_CONTRACTS='<contents of that file>'`.

`NEXT_PUBLIC_ELYSIUM_RPC` overrides the RPC (the public `rpc.elysium.kinetiq.xyz` is rate-limited; use a provider
endpoint in production). Names are read from contract events, so once there are many names an indexer will be faster.

Everything else (suffix, prices shown in preview, launchpad link, burn token ticker) is in `lib/config.ts`.
