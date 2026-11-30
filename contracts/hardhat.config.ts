import type { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const ELYSIUM_RPC = process.env.ELYSIUM_RPC ?? "https://rpc.elysium.kinetiq.xyz";

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.26",
    settings: { optimizer: { enabled: true, runs: 500 }, evmVersion: "cancun", viaIR: true },
  },
  paths: { sources: "./src" },
  networks: {
    hardhat: process.env.FORK
      ? { forking: { url: ELYSIUM_RPC, blockNumber: process.env.FORK_BLOCK ? Number(process.env.FORK_BLOCK) : undefined }, chainId: 99901 }
      : {},
    elysium: {
      url: ELYSIUM_RPC,
      chainId: 99901,
      accounts: process.env.DEPLOYER_KEY ? [process.env.DEPLOYER_KEY] : [],
    },
  },
  mocha: { timeout: 600_000 },
};

export default config;
