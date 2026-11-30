# MontraID contracts (Elysium mainnet)

Solidity 0.8.26, OpenZeppelin 5, Hardhat.

| Contract | Role |
| --- | --- |
| `MontraRegistrar` | ERC-721 for `.montra` names. id = `keccak256(label)`. Expiry + 30-day grace; expired names can't move or be used. On-chain SVG `tokenURI`. |
| `MontraResolver` | Address + text records and primary names. Records are keyed by (name, current owner), so they reset when a name changes hands. |
| `MontraController` | Public `register` / `renew`. USD prices per year by length (3: $50, 4: $15, 5: $5, 6+: $1), +$100 from a wallet's 3rd name, 5 names max, 1–10 years. Paid in HYPE; excess refunded. |
| `ManualPriceSource` | HYPE/USD price posted by a keeper (Elysium has no oracle). Rejected when older than 1 hour; a keeper move is capped at 20%. Swap for an oracle via `controller.setPriceSource`. |
| `FeeSplitter` | Immutable 50/50 split: `BuybackBurner` / team. |
| `BuybackBurner` | No withdraw. Swaps HYPE for the burn token on its Uniswap v4 pool (Montra pool) and sends the output to `0x…dEaD` in the same transaction. Keeper-run with `minOut`. Pool set once. |
| `MontraLaunchpad` | Owner of a name launches its ticker on Montra (`budi.montra` → `$BUDI`), one per name. 100% of the creator-fee share goes to the name's `NameVault`. `claimFees(id)` pulls accrued fees into the vault. |
| `NameMarket` | Fixed-price marketplace for names in HYPE. Non-custodial (per-name approval, cleared on any transfer, so stale listings can't revive). Exact-price buys; 2.5% fee (max 10%) to the splitter. |
| `NameVault` | Per-name clone. Only the *current* name owner can withdraw or call out, so fees follow the name when it's sold. |

## Montra integration

Montra hasn't published an ABI. The launcher call (`src/MontraLaunchLib.sol`) was reverse-engineered from
mainnet launch transactions to the launcher proxy `0x38d3…cd15`: selector `0x579ba2d5`, one struct argument, returns
`(token, poolId)`. Pools are native HYPE / token, dynamic fee, tick spacing 200, hook `0x6b12…f8ec`, on PoolManager
`0xe2e1…23f1`. Creator fees are pulled with the hook's `0x96c144f0(poolId, recipient)`.

`test/fork.test.ts` runs the whole flow against a fork of mainnet (register → launch on Montra → buyback & burn
through the Montra pool → claim creator fees). **Run it again right before deploying**, since Montra's launcher is
upgradeable.

## Commands

```bash
npm install
npm test               # unit tests (mocks)
npm run test:fork      # against an Elysium mainnet fork (needs RPC access)
```

Hardhat's compiler download ignores HTTPS proxies; if `compile` fails with HH502, put
`solc-linux-amd64-v0.8.26+commit.8a97fa7a` from binaries.soliditylang.org into
`~/.cache/hardhat-nodejs/compilers-v2/linux-amd64/` together with that folder's `list.json`.

## Deploy

```bash
DEPLOYER_KEY=0x... TEAM=0xTeamMultisig OWNER=0xAdminMultisig KEEPER=0xKeeper HYPE_USD=36.4 npm run deploy
```

Writes `deployments/elysium.json`. Then:

1. If `OWNER` differs from the deployer, call `acceptOwnership()` from `OWNER` on the price source and burner.
2. Put the JSON into the web app (`lib/config.ts` → `deployed`, or the `NEXT_PUBLIC_MONTRAID_CONTRACTS` env variable).
3. Run `scripts/keeper.ts` every few minutes with the keeper key (posts the HYPE price from Hyperliquid, runs buybacks).
4. When `$MID` is launched on Montra: `BURN_TOKEN=0x... npx hardhat run scripts/set-burn-pool.ts --network elysium`.

## Trust assumptions

- The owner can change prices, the price source, wallet limits, controllers on the registrar, and the Montra
  launcher/hook address on the launchpad. Use a multisig.
- The keeper can move the HYPE price up to 20% per update and decide when buybacks run, but can't take funds.
- Not audited. Get an audit before significant value flows through it.
