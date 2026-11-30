// One-time: points the BuybackBurner at the $MID pool once the token is launched on Montra.
//   BURN_TOKEN=0x... npx hardhat run scripts/set-burn-pool.ts --network elysium
import { ethers, network } from "hardhat";
import fs from "fs";
import path from "path";

async function main() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deployments", `${network.name}.json`), "utf8"));
  const token = process.env.BURN_TOKEN;
  if (!token || !ethers.isAddress(token)) throw new Error("set BURN_TOKEN");
  const burner = await ethers.getContractAt("BuybackBurner", d.burner);
  // Every Montra pool: native HYPE / token, dynamic fee (0x800000), tick spacing 200, Montra's hook.
  const key = { currency0: ethers.ZeroAddress, currency1: token, fee: 0x800000, tickSpacing: 200, hooks: d.montraHook };
  await (await burner.setPool(key)).wait();
  console.log("burn pool set:", key);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
