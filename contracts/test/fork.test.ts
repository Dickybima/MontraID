// Runs against a fork of Elysium mainnet: `npm run test:fork` (sets FORK=1).
// Checks the parts that depend on contracts we don't control: Montra's launcher calldata and the
// Uniswap v4 swap through a Montra pool (with Montra's hook).
import { expect } from "chai";
import { ethers, network } from "hardhat";

const MONTRA_LAUNCHER = "0x38d3ef3a06d18fa3286fb5deafe611be725fcd15";
const POOL_MANAGER = "0xe2e105d3f7209a9da11f83ccf3e7398a753823f1";
const MONTRA_HOOK = "0x6b1216a40b65c83e9c9e18a562c446697b8cf8ec";
const YEAR = 365n * 24n * 3600n;
const E18 = 10n ** 18n;

(process.env.FORK ? describe : describe.skip)("Elysium mainnet fork", () => {
  it("is Elysium mainnet", async () => {
    expect((await ethers.provider.getNetwork()).chainId).to.equal(99901n);
    expect(await ethers.provider.getCode(MONTRA_LAUNCHER)).to.not.equal("0x");
  });

  it("registers a name, launches its ticker on Montra, and burns through the new token's pool", async () => {
    const [owner, alice, keeper] = await ethers.getSigners();

    const registrar = await (await ethers.getContractFactory("MontraRegistrar")).deploy(owner.address);
    const resolver = await (await ethers.getContractFactory("MontraResolver")).deploy(registrar);
    const price = await (await ethers.getContractFactory("ManualPriceSource")).deploy(owner.address, 36n * E18, 3600, 2000);
    const burner = await (await ethers.getContractFactory("BuybackBurner")).deploy(owner.address, POOL_MANAGER);
    const splitter = await (await ethers.getContractFactory("FeeSplitter")).deploy(burner, owner.address, 5000);
    const controller = await (await ethers.getContractFactory("MontraController")).deploy(owner.address, registrar, resolver, price, splitter);
    await registrar.setController(controller, true);
    const launchpad = await (await ethers.getContractFactory("MontraLaunchpad")).deploy(owner.address, registrar, MONTRA_LAUNCHER, MONTRA_HOOK);

    const label = "montraidfork";
    const [, hype] = await controller.registerPrice(label, YEAR, alice.address);
    await controller.connect(alice).register(label, YEAR, true, { value: hype });
    const id = await registrar.idOf(label);

    // Launch with a small first buy.
    const tx = await launchpad.connect(alice).launch(
      label,
      { tokenName: "MontraID Fork", image: "", description: "fork test", website: "", x: "", minTokensOut: 0 },
      { value: E18 / 100n },
    );
    const rcpt = await tx.wait();
    const token = await launchpad.tokenOf(id);
    console.log("      launched token", token, "gas", rcpt!.gasUsed.toString());
    const erc20 = await ethers.getContractAt("IERC20Metadata", token);
    expect(await erc20.symbol()).to.equal("MONTRAIDFORK");
    expect(await erc20.balanceOf(alice.address)).to.be.gt(0n);

    // Use the freshly launched token as the burn token: same pool shape as any Montra token.
    await burner.setPool({ currency0: ethers.ZeroAddress, currency1: token, fee: 0x800000, tickSpacing: 200, hooks: MONTRA_HOOK });
    await burner.setKeeper(keeper.address, true);
    await splitter.distribute();
    const inBurner = await ethers.provider.getBalance(burner);
    expect(inBurner).to.be.gt(0n);

    const dead = "0x000000000000000000000000000000000000dEaD";
    const deadBefore = await erc20.balanceOf(dead);
    await burner.connect(keeper).buyback(0, 1);
    const burned = (await erc20.balanceOf(dead)) - deadBefore;
    console.log("      burned", ethers.formatEther(burned), "for", ethers.formatEther(inBurner), "HYPE");
    expect(burned).to.be.gt(0n);
    expect(await burner.totalBurned()).to.equal(burned);
    expect(await ethers.provider.getBalance(burner)).to.equal(0n);

    // Creator fees from that swap accrue in Montra's hook; claim them into the name's vault.
    const vault = await launchpad.vaultOf(id);
    const before = await ethers.provider.getBalance(vault);
    const tokBefore = await erc20.balanceOf(vault);
    await launchpad.connect(keeper).claimFees(id);
    const gotHype = (await ethers.provider.getBalance(vault)) - before;
    const gotTok = (await erc20.balanceOf(vault)) - tokBefore;
    console.log("      claimed into vault:", ethers.formatEther(gotHype), "HYPE,", ethers.formatEther(gotTok), "tokens");
    expect(gotHype + gotTok).to.be.gt(0n);

    // Only the name owner can move them out.
    const v = await ethers.getContractAt("NameVault", vault);
    await expect(v.connect(keeper).withdraw(ethers.ZeroAddress, keeper.address, gotHype)).to.be.revertedWithCustomError(v, "NotNameOwner");
    if (gotHype > 0n) await v.connect(alice).withdraw(ethers.ZeroAddress, alice.address, gotHype);
    void network;
  });
});
