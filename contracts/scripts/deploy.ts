// Deploys MontraID to Elysium mainnet.
//
//   DEPLOYER_KEY=0x...            private key paying for deployment (keep it out of git)
//   TEAM=0x...                    receives the team half of name fees (use a multisig)
//   OWNER=0x...                   admin of every contract (defaults to the deployer; a multisig is better)
//   HYPE_USD=36.4                 optional: starting HYPE/USD price (default: live price from Hyperliquid)
//   KEEPER=0x...                  optional: address allowed to post prices and run buybacks
//   MAX_PRICE_AGE=21600           optional: seconds a posted price stays valid (default 6 hours)
//
//   npm run deploy
import { ethers, network } from "hardhat";
import fs from "fs";
import path from "path";

const MONTRA_LAUNCHER = "0x38d3ef3a06d18fa3286fb5deafe611be725fcd15";
const MONTRA_HOOK = "0x6b1216a40b65c83e9c9e18a562c446697b8cf8ec";
const POOL_MANAGER = "0xe2e105d3f7209a9da11f83ccf3e7398a753823f1";

async function hypeFromHyperliquid(): Promise<bigint> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "allMids" }),
  });
  const mids = (await r.json()) as Record<string, string>;
  if (!mids.HYPE) throw new Error("could not fetch the HYPE price; set HYPE_USD");
  return ethers.parseEther(Number(mids.HYPE).toFixed(6));
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const chainId = (await ethers.provider.getNetwork()).chainId;
  if (network.name === "elysium" && chainId !== 99901n) throw new Error(`expected Elysium mainnet (99901), got ${chainId}`);

  const team = process.env.TEAM;
  if (!team || !ethers.isAddress(team)) throw new Error("set TEAM to the address that receives the team share");
  const owner = process.env.OWNER && ethers.isAddress(process.env.OWNER) ? process.env.OWNER : deployer.address;
  const hypeUsd = process.env.HYPE_USD ? ethers.parseEther(process.env.HYPE_USD) : await hypeFromHyperliquid();
  if (hypeUsd === 0n) throw new Error("set HYPE_USD, e.g. HYPE_USD=36.4");
  console.log(`starting HYPE price $${ethers.formatEther(hypeUsd)}`);

  console.log(`network ${network.name} (${chainId}), deployer ${deployer.address}, owner ${owner}, team ${team}`);
  console.log(`deployer balance ${ethers.formatEther(await ethers.provider.getBalance(deployer.address))} HYPE`);
  const startBlock = await ethers.provider.getBlockNumber();

  // The deployer is the temporary owner so it can wire things up, then hands over to OWNER.
  const registrar = await (await ethers.getContractFactory("MontraRegistrar")).deploy(deployer.address);
  await registrar.waitForDeployment();
  console.log("registrar", await registrar.getAddress());

  const resolver = await (await ethers.getContractFactory("MontraResolver")).deploy(registrar);
  await resolver.waitForDeployment();
  console.log("resolver", await resolver.getAddress());

  // A posted price stays valid for MAX_PRICE_AGE; a keeper may move it at most 20% per update.
  const maxAge = Number(process.env.MAX_PRICE_AGE || 6 * 3600);
  const price = await (await ethers.getContractFactory("ManualPriceSource")).deploy(deployer.address, hypeUsd, maxAge, 2000);
  await price.waitForDeployment();
  console.log("priceSource", await price.getAddress());

  const burner = await (await ethers.getContractFactory("BuybackBurner")).deploy(deployer.address, POOL_MANAGER);
  await burner.waitForDeployment();
  console.log("burner", await burner.getAddress());

  const splitter = await (await ethers.getContractFactory("FeeSplitter")).deploy(burner, team, 5000);
  await splitter.waitForDeployment();
  console.log("splitter", await splitter.getAddress());

  const controller = await (await ethers.getContractFactory("MontraController")).deploy(owner, registrar, resolver, price, splitter);
  await controller.waitForDeployment();
  console.log("controller", await controller.getAddress());

  const launchpad = await (await ethers.getContractFactory("MontraLaunchpad")).deploy(owner, registrar, MONTRA_LAUNCHER, MONTRA_HOOK);
  await launchpad.waitForDeployment();
  console.log("launchpad", await launchpad.getAddress());

  await (await registrar.setController(controller, true)).wait();
  if (process.env.KEEPER && ethers.isAddress(process.env.KEEPER)) {
    await (await price.setKeeper(process.env.KEEPER, true)).wait();
    await (await burner.setKeeper(process.env.KEEPER, true)).wait();
  }
  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    await (await registrar.transferOwnership(owner)).wait();
    await (await price.transferOwnership(owner)).wait(); // Ownable2Step: OWNER must call acceptOwnership()
    await (await burner.transferOwnership(owner)).wait(); // Ownable2Step: OWNER must call acceptOwnership()
    console.log("ownership sent to", owner, "(price source and burner need acceptOwnership from it)");
  }

  const out = {
    chainId: Number(chainId),
    deployBlock: startBlock,
    deployedAt: new Date().toISOString(),
    registrar: await registrar.getAddress(),
    resolver: await resolver.getAddress(),
    controller: await controller.getAddress(),
    priceSource: await price.getAddress(),
    splitter: await splitter.getAddress(),
    burner: await burner.getAddress(),
    launchpad: await launchpad.getAddress(),
    montraLauncher: MONTRA_LAUNCHER,
    montraHook: MONTRA_HOOK,
    poolManager: POOL_MANAGER,
  };
  const dir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${network.name}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log("\nwrote", file);
  if (network.name === "elysium") {
    // The web app reads this file: once committed, the site switches from preview to on-chain.
    const web = path.join(__dirname, "..", "..", "lib", "deployment.json");
    fs.writeFileSync(web, JSON.stringify(out, null, 2) + "\n");
    console.log("wrote", web);
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
