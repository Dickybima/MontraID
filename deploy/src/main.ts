// Browser deploy page for MontraID: deploys every contract from the connected wallet.
// Bundled into deploy/app.js with `npm run deploy-page` (esbuild).

import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  encodeDeployData,
  encodeFunctionData,
  formatEther,
  http,
  getAddress,
  isAddress,
  parseEther,
  type Abi,
  type Address,
  type EIP1193Provider,
  type Hex,
} from "viem";

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

type Artifact = { abi: Abi; bytecode: Hex };
type Artifacts = Record<string, Artifact>;

const CHAIN_ID = 99901;
const RPC = "https://rpc.elysium.kinetiq.xyz";
const EXPLORER = "https://elysium.kinetiq.xyz/explorer";
const MONTRA_LAUNCHER = "0x38d3ef3a06d18fa3286fb5deafe611be725fcd15" as Address;
const MONTRA_HOOK = "0x6b1216a40b65c83e9c9e18a562c446697b8cf8ec" as Address;
const POOL_MANAGER = "0xe2e105d3f7209a9da11f83ccf3e7398a753823f1" as Address;
const PRICE_MAX_AGE = 30n * 24n * 3600n; // a posted price stays valid 30 days
const PRICE_MAX_MOVE_BPS = 2000n; // keepers may move it 20% per update (the owner may override)

const elysium = defineChain({
  id: CHAIN_ID,
  name: "Elysium",
  nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
  blockExplorers: { default: { name: "Elysium Explorer", url: EXPLORER } },
});

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const show = (id: string, on = true) => $(id).classList.toggle("hidden", !on);

let account: Address | null = null;
let artifacts: Artifacts;

/** The live deployment the website uses (lib/deployment.json in the repo), if any. */
type Live = { registrar: Address; resolver: Address; splitter: Address; priceSource: Address; controller: Address; owner?: Address; team?: Address; feesTo?: Address; market?: Address };
let live: Live | null = null;

function provider() {
  if (!window.ethereum) throw new Error("Wallet tidak ditemukan. Buka halaman ini di browser yang ada MetaMask/Rabby, atau di browser bawaan aplikasi MetaMask.");
  return window.ethereum;
}
// Reads, gas estimates and receipts go straight to the Elysium RPC: some wallets (e.g. OKX) can't
// estimate gas on Elysium themselves, so every transaction is sent with gas and fees filled in.
// `?rpc=` overrides the RPC (used for testing against a local fork).
const RPC_URL = new URLSearchParams(location.search).get("rpc") || RPC;
const rpcClient = createPublicClient({ chain: elysium, transport: http(RPC_URL), pollingInterval: 1000 });
const pub = () => rpcClient;
const wal = () => createWalletClient({ account: account!, chain: elysium, transport: custom(provider()) });

/** Sends a fully specified transaction (gas + EIP-1559 fees), so the wallet only has to sign. */
async function sendTx(tx: { to?: Address; data: Hex }) {
  const gasEstimate = await rpcClient.estimateGas({ account: account!, to: tx.to, data: tx.data });
  const block = await rpcClient.getBlock();
  const base = block.baseFeePerGas ?? (await rpcClient.getGasPrice());
  const maxPriorityFeePerGas = 1_000_000n; // 0.001 gwei
  const maxFeePerGas = base * 2n + maxPriorityFeePerGas;
  return wal().sendTransaction({
    account: account!,
    chain: elysium,
    to: tx.to ?? null,
    data: tx.data,
    gas: (gasEstimate * 13n) / 10n,
    maxFeePerGas,
    maxPriorityFeePerGas,
  });
}

function setError(msg: string | null) {
  $("error").textContent = msg ?? "";
  show("error", !!msg);
}
function errText(e: unknown) {
  const x = e as { shortMessage?: string; message?: string };
  return (x?.shortMessage ?? x?.message ?? String(e)).split("\n")[0];
}

// ---------------------------------------------------------------- wallet

async function ensureChain() {
  const eth = provider();
  const hex = `0x${CHAIN_ID.toString(16)}`;
  if ((await eth.request({ method: "eth_chainId" })) === hex) return;
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch {
    await eth.request({
      method: "wallet_addEthereumChain",
      params: [{ chainId: hex, chainName: "Elysium", nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: [RPC], blockExplorerUrls: [EXPLORER] }],
    });
  }
}

async function connect() {
  setError(null);
  try {
    const [a] = (await provider().request({ method: "eth_requestAccounts" })) as Address[];
    account = getAddress(a);
    await ensureChain();
    const bal = await pub().getBalance({ address: account });
    $("account").textContent = account;
    $("balance").textContent = `${Number(formatEther(bal)).toFixed(4)} HYPE`;
    show("low-balance", bal < parseEther("0.01"));
    const team = $<HTMLInputElement>("team");
    if (!team.value) team.value = account;
    show("step-connect", false);
    if (live) {
      show("step-live");
      show("step-price");
      show("step-prices");
      show("step-fees");
      checkMarket();
      loadPrices();
      initFees();
      initReset();
      show("step-reset");
    } else {
      show("step-config");
      renderProgress();
    }
    loadPrice();
  } catch (e) {
    setError(errText(e));
  }
}

// ----------------------------------------------------------------- price

async function loadPrice() {
  const input = $<HTMLInputElement>("price");
  try {
    const r = await fetch("https://api.hyperliquid.xyz/info", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "allMids" }),
    });
    const mids = (await r.json()) as Record<string, string>;
    if (mids.HYPE) {
      input.value = Number(mids.HYPE).toFixed(2);
      $<HTMLInputElement>("price-update").value = input.value;
      $("price-note").textContent = "Harga live dari Hyperliquid.";
      return;
    }
  } catch {}
  $("price-note").textContent = "Tidak bisa mengambil harga otomatis. Isi harga HYPE saat ini dalam USD.";
}

// ---------------------------------------------------------------- deploy

type Saved = Record<string, string>; // step -> address (or "done"), plus "deployBlock"
const key = () => `montraid-deploy-${account}`;
function saved(): Saved {
  try {
    return JSON.parse(localStorage.getItem(key()) || "{}");
  } catch {
    return {};
  }
}
function save(s: Saved) {
  try {
    localStorage.setItem(key(), JSON.stringify(s));
  } catch {}
}

const STEPS = [
  ["registrar", "Registrar (NFT nama .montra)"],
  ["resolver", "Resolver (alamat, bio, nama utama)"],
  ["priceSource", "Sumber harga HYPE/USD"],
  ["burner", "Buyback & burn"],
  ["splitter", "Pembagi biaya 50/50"],
  ["controller", "Controller (pendaftaran & harga)"],
  ["launchpad", "Launchpad Montra"],
  ["wire", "Izinkan controller mendaftarkan nama"],
] as const;

function renderProgress(active?: string) {
  const s = account ? saved() : {};
  $("progress").innerHTML = STEPS.map(([k, label], i) => {
    const done = !!s[k];
    const cls = done ? "done" : k === active ? "active" : "";
    const mark = done ? "✓" : k === active ? "…" : String(i + 1);
    return `<li class="${cls}"><span class="mark">${mark}</span><span>${label}</span></li>`;
  }).join("");
}

async function deployOne(name: string, args: unknown[]) {
  const a = artifacts[name];
  const hash = await sendTx({ data: encodeDeployData({ abi: a.abi, bytecode: a.bytecode, args }) });
  const r = await pub().waitForTransactionReceipt({ hash });
  if (r.status !== "success" || !r.contractAddress) throw new Error(`Deploy ${name} gagal`);
  return { address: r.contractAddress, block: r.blockNumber };
}

async function exists(addr?: string) {
  if (!addr) return false;
  const code = await pub().getCode({ address: addr as Address });
  return !!code && code !== "0x";
}

async function deploy() {
  setError(null);
  const team = $<HTMLInputElement>("team").value.trim();
  const priceUsd = Number($<HTMLInputElement>("price").value);
  if (!isAddress(team)) return setError("Alamat tim tidak valid.");
  if (!(priceUsd > 0)) return setError("Isi harga HYPE dalam USD, misalnya 36.40.");
  const btn = $<HTMLButtonElement>("deploy");
  btn.disabled = true;

  try {
    await ensureChain();
    const s = saved();
    const owner = account!;
    const step = async (k: string, fn: () => Promise<{ address?: string; block?: bigint } | void>) => {
      if (s[k] && (k === "wire" || (await exists(s[k])))) return;
      renderProgress(k);
      const r = await fn();
      s[k] = r?.address ?? "done";
      if (r?.block && !s.deployBlock) s.deployBlock = r.block.toString();
      save(s);
      renderProgress();
    };

    await step("registrar", () => deployOne("MontraRegistrar", [owner]));
    await step("resolver", () => deployOne("MontraResolver", [s.registrar]));
    await step("priceSource", () =>
      deployOne("ManualPriceSource", [owner, parseEther(priceUsd.toFixed(6)), PRICE_MAX_AGE, PRICE_MAX_MOVE_BPS]),
    );
    await step("burner", () => deployOne("BuybackBurner", [owner, POOL_MANAGER]));
    await step("splitter", () => deployOne("FeeSplitter", [s.burner, getAddress(team), 5000n]));
    await step("controller", () => deployOne("MontraController", [owner, s.registrar, s.resolver, s.priceSource, s.splitter]));
    await step("launchpad", () => deployOne("MontraLaunchpad", [owner, s.registrar, MONTRA_LAUNCHER, MONTRA_HOOK]));
    await step("wire", async () => {
      const hash = await sendTx({
        to: s.registrar as Address,
        data: encodeFunctionData({ abi: artifacts.MontraRegistrar.abi, functionName: "setController", args: [s.controller, true] }),
      });
      const r = await pub().waitForTransactionReceipt({ hash });
      if (r.status !== "success") throw new Error("setController gagal");
    });
    showResult();
  } catch (e) {
    setError(errText(e) + " — klik Deploy lagi untuk melanjutkan; kontrak yang sudah jadi tidak dibuat ulang.");
  } finally {
    btn.disabled = false;
  }
}

function result() {
  const s = saved();
  return {
    chainId: CHAIN_ID,
    deployBlock: Number(s.deployBlock),
    deployedAt: new Date().toISOString(),
    registrar: s.registrar,
    resolver: s.resolver,
    controller: s.controller,
    priceSource: s.priceSource,
    splitter: s.splitter,
    burner: s.burner,
    launchpad: s.launchpad,
    montraLauncher: MONTRA_LAUNCHER,
    montraHook: MONTRA_HOOK,
    poolManager: POOL_MANAGER,
  };
}

function showResult() {
  show("step-config", false);
  show("step-done");
  show("step-price");
  const json = JSON.stringify(result(), null, 2);
  $<HTMLTextAreaElement>("result").value = json;
  $("registrar-link").setAttribute("href", `${EXPLORER}/address/${saved().registrar}`);
}

async function copyResult() {
  const t = $<HTMLTextAreaElement>("result");
  try {
    await navigator.clipboard.writeText(t.value);
  } catch {
    t.select();
    document.execCommand("copy");
  }
  $("copy").textContent = "Tersalin ✓";
  setTimeout(() => ($("copy").textContent = "Salin"), 2000);
}

// ---------------------------------------------------------- price update

async function updatePrice() {
  setError(null);
  const s = saved();
  const priceUsd = Number($<HTMLInputElement>("price-update").value);
  const priceSource = s.priceSource ?? live?.priceSource;
  if (!priceSource) return setError("Belum ada deploy dari wallet ini.");
  if (!(priceUsd > 0)) return setError("Isi harga HYPE dalam USD.");
  try {
    await ensureChain();
    const hash = await sendTx({
      to: priceSource as Address,
      data: encodeFunctionData({ abi: artifacts.ManualPriceSource.abi, functionName: "update", args: [parseEther(priceUsd.toFixed(6))] }),
    });
    await pub().waitForTransactionReceipt({ hash });
    $("price-update-note").textContent = `Harga diperbarui ke $${priceUsd}.`;
  } catch (e) {
    setError(errText(e));
  }
}

// ------------------------------------------------------------------ boot

// ------------------------------------------------------------ marketplace

const marketKey = () => `montraid-market-${account}`;

// ------------------------------------------------------------ name prices

const LENGTHS = [3n, 4n, 5n];

async function loadPrices() {
  if (!live?.controller) return;
  const abi = artifacts.MontraController.abi;
  try {
    const [p3, p4, p5, d] = await Promise.all([
      ...LENGTHS.map((l) => rpcClient.readContract({ address: live!.controller, abi, functionName: "yearlyUsdByLength", args: [l] }) as Promise<bigint>),
      rpcClient.readContract({ address: live!.controller, abi, functionName: "defaultYearlyUsd" }) as Promise<bigint>,
    ]);
    const usd = (x: bigint) => String(Number(formatEther(x)));
    $<HTMLInputElement>("p3").value = usd(p3 || d);
    $<HTMLInputElement>("p4").value = usd(p4 || d);
    $<HTMLInputElement>("p5").value = usd(p5 || d);
    $<HTMLInputElement>("p6").value = usd(d);
  } catch (e) {
    $("prices-note").textContent = "Tidak bisa membaca harga: " + errText(e);
  }
}

async function savePrices() {
  setError(null);
  if (!live?.controller) return setError("Kontrak controller tidak ditemukan.");
  const vals = ["p3", "p4", "p5", "p6"].map((id) => $<HTMLInputElement>(id).value.trim());
  if (vals.some((v) => v === "" || !(Number(v) >= 0))) return setError("Isi semua harga (angka, 0 = gratis).");
  const [u3, u4, u5, u6] = vals.map((v) => parseEther(Number(v).toFixed(6)));
  // A per-length price of 0 means "use the default" in the contract, so a free short name is
  // stored as 1 wei of USD (rounds to 0 HYPE) rather than 0.
  const fix = (u: bigint) => (u === 0n ? 1n : u);
  const btn = $<HTMLButtonElement>("prices-btn");
  btn.disabled = true;
  try {
    await ensureChain();
    const hash = await sendTx({
      to: live.controller,
      data: encodeFunctionData({ abi: artifacts.MontraController.abi, functionName: "setYearlyPrices", args: [LENGTHS, [fix(u3), fix(u4), fix(u5)], u6] }),
    });
    await pub().waitForTransactionReceipt({ hash });
    $("prices-note").textContent = `Tersimpan: 3 huruf $${vals[0]}, 4 huruf $${vals[1]}, 5 huruf $${vals[2]}, 6+ huruf $${vals[3]} per tahun.`;
  } catch (e) {
    setError(errText(e));
  } finally {
    btn.disabled = false;
  }
}

// ------------------------------------------------- 100% of fees to the team

const FEE_STEPS = [
  ["controller", "Pasang Controller baru (biaya → wallet tim)"],
  ["prices", "Salin harga dan aturan wallet"],
  ["enable", "Aktifkan Controller baru"],
  ["disable", "Nonaktifkan Controller lama"],
  ["market", "Biaya Market → wallet tim"],
] as const;
const feesKey = () => `montraid-fees-${account}`;
function feesSaved(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(feesKey()) || "{}");
  } catch {
    return {};
  }
}
function feesSave(s: Record<string, string>) {
  try {
    localStorage.setItem(feesKey(), JSON.stringify(s));
  } catch {}
}
function renderFees(active?: string) {
  const s = feesSaved();
  $("fees-progress").innerHTML = FEE_STEPS.filter(([k]) => k !== "market" || live?.market)
    .map(([k, label], i) => {
      const done = !!s[k];
      const cls = done ? "done" : k === active ? "active" : "";
      return `<li class="${cls}"><span class="mark">${done ? "✓" : k === active ? "…" : i + 1}</span><span>${label}</span></li>`;
    })
    .join("");
}

// ----------------------------------------------------- reset the namespace

const RESET_STEPS = [
  ["registrar", "Registrar baru (NFT nama .montra)"],
  ["resolver", "Resolver baru"],
  ["controller", "Controller baru (biaya → wallet tim)"],
  ["prices", "Salin harga dan aturan wallet"],
  ["enable", "Aktifkan Controller di Registrar baru"],
  ["market", "Market baru (2,5% → wallet tim)"],
  ["retire", "Nonaktifkan sistem lama"],
] as const;
const resetKey = () => `montraid-reset-${account}`;
function resetSaved(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(resetKey()) || "{}");
  } catch {
    return {};
  }
}
function resetSave(s: Record<string, string>) {
  try {
    localStorage.setItem(resetKey(), JSON.stringify(s));
  } catch {}
}
function renderReset(active?: string) {
  const s = resetSaved();
  $("reset-progress").innerHTML = RESET_STEPS.map(([k, label], i) => {
    const done = !!s[k];
    const cls = done ? "done" : k === active ? "active" : "";
    return `<li class="${cls}"><span class="mark">${done ? "✓" : k === active ? "…" : i + 1}</span><span>${label}</span></li>`;
  }).join("");
}
function resetResult() {
  const s = resetSaved();
  return { chainId: CHAIN_ID, deployBlock: Number(s.deployBlock), registrar: s.registrar, resolver: s.resolver, controller: s.controller, market: s.market, feesTo: s.team };
}
function showResetDone() {
  $<HTMLTextAreaElement>("reset-result").value = JSON.stringify(resetResult(), null, 2);
  show("reset-done");
}

function initReset() {
  const team = $<HTMLInputElement>("reset-team");
  if (!team.value) team.value = live?.feesTo ?? live?.team ?? account!;
  renderReset();
  if (live?.owner && live.owner.toLowerCase() !== account!.toLowerCase()) {
    $<HTMLButtonElement>("reset-btn").disabled = true;
    $("reset-progress").innerHTML = "<li>Hubungkan wallet admin untuk memakai fitur ini.</li>";
  } else if (resetSaved().retire) {
    showResetDone();
  }
}

async function resetNames() {
  setError(null);
  if (!live) return;
  if (!$<HTMLInputElement>("reset-confirm").checked) return setError("Centang dulu konfirmasi reset.");
  const team = $<HTMLInputElement>("reset-team").value.trim();
  if (!isAddress(team)) return setError("Alamat wallet tim tidak valid.");
  const btn = $<HTMLButtonElement>("reset-btn");
  btn.disabled = true;
  const C = artifacts.MontraController.abi;
  const R = artifacts.MontraRegistrar.abi;
  try {
    await ensureChain();
    const s = resetSaved();
    s.team = getAddress(team);
    resetSave(s);
    const wait = async (hash: Hex) => {
      const r = await pub().waitForTransactionReceipt({ hash });
      if (r.status !== "success") throw new Error("Transaksi gagal");
      return r;
    };
    const deploy = async (name: string, args: unknown[]) => {
      const a = artifacts[name];
      const r = await wait(await sendTx({ data: encodeDeployData({ abi: a.abi, bytecode: a.bytecode, args }) }));
      if (!r.contractAddress) throw new Error(`Deploy ${name} gagal`);
      if (!s.deployBlock) s.deployBlock = r.blockNumber.toString();
      return r.contractAddress as string;
    };
    const step = async (k: string, fn: () => Promise<string | void>) => {
      if (s[k]) return;
      renderReset(k);
      s[k] = (await fn()) || "done";
      resetSave(s);
      renderReset();
    };
    const readOld = (fn: string, args: unknown[] = []) => rpcClient.readContract({ address: live!.controller, abi: C, functionName: fn, args }) as Promise<bigint>;

    await step("registrar", () => deploy("MontraRegistrar", [account]));
    await step("resolver", () => deploy("MontraResolver", [s.registrar]));
    await step("controller", () => deploy("MontraController", [account, s.registrar, s.resolver, live!.priceSource, s.team]));
    await step("prices", async () => {
      const lengths = [3n, 4n, 5n];
      const usd = await Promise.all(lengths.map((l) => readOld("yearlyUsdByLength", [l])));
      const def = await readOld("defaultYearlyUsd");
      const extra = await readOld("extraUsdAfterTwo");
      const max = await readOld("maxPerWallet");
      await wait(await sendTx({ to: s.controller as Address, data: encodeFunctionData({ abi: C, functionName: "setYearlyPrices", args: [lengths, usd, def] }) }));
      await wait(await sendTx({ to: s.controller as Address, data: encodeFunctionData({ abi: C, functionName: "setWalletRules", args: [extra, max] }) }));
    });
    await step("enable", async () => {
      await wait(await sendTx({ to: s.registrar as Address, data: encodeFunctionData({ abi: R, functionName: "setController", args: [s.controller, true] }) }));
    });
    await step("market", () => deploy("NameMarket", [account, s.registrar, s.team, 250n]));
    await step("retire", async () => {
      await wait(await sendTx({ to: live!.registrar, data: encodeFunctionData({ abi: R, functionName: "setController", args: [live!.controller, false] }) }));
    });
    showResetDone();
  } catch (e) {
    setError(errText(e) + " — klik tombolnya lagi untuk melanjutkan dari langkah terakhir.");
  } finally {
    btn.disabled = false;
  }
}

async function initFees() {
  const team = $<HTMLInputElement>("fees-team");
  if (!team.value) team.value = live?.team ?? account!;
  renderFees();
  const s = feesSaved();
  if (live?.owner && live.owner.toLowerCase() !== account!.toLowerCase()) {
    $<HTMLButtonElement>("fees-btn").disabled = true;
    $("fees-done").textContent = "Hubungkan wallet admin untuk memakai fitur ini.";
    show("fees-done");
  } else if (s.market || (s.disable && !live?.market)) {
    showFeesDone(s.controller);
  }
}

function showFeesDone(controller: string) {
  $("fees-done").innerHTML = `Selesai. Controller baru: <span style="font-family:ui-monospace,monospace;overflow-wrap:anywhere">${controller}</span>. Kabari Claude di chat: "biaya sudah 100% ke wallet tim".`;
  show("fees-done");
}

async function switchFees() {
  setError(null);
  if (!live) return;
  const team = $<HTMLInputElement>("fees-team").value.trim();
  if (!isAddress(team)) return setError("Alamat wallet tim tidak valid.");
  const btn = $<HTMLButtonElement>("fees-btn");
  btn.disabled = true;
  const C = artifacts.MontraController.abi;
  const R = artifacts.MontraRegistrar.abi;
  try {
    await ensureChain();
    const s = feesSaved();
    const step = async (k: string, fn: () => Promise<string | void>) => {
      if (s[k]) return;
      renderFees(k);
      s[k] = (await fn()) || "done";
      feesSave(s);
      renderFees();
    };
    const wait = async (hash: Hex) => {
      const r = await pub().waitForTransactionReceipt({ hash });
      if (r.status !== "success") throw new Error("Transaksi gagal");
      return r;
    };
    const read = (fn: string, args: unknown[] = []) => rpcClient.readContract({ address: live!.controller, abi: C, functionName: fn, args }) as Promise<bigint>;

    await step("controller", async () => {
      const a = artifacts.MontraController;
      const hash = await sendTx({ data: encodeDeployData({ abi: a.abi, bytecode: a.bytecode, args: [account, live!.registrar, live!.resolver, live!.priceSource, getAddress(team)] }) });
      const r = await wait(hash);
      if (!r.contractAddress) throw new Error("Deploy Controller gagal");
      return r.contractAddress;
    });
    const next = s.controller as Address;

    await step("prices", async () => {
      const lengths = [3n, 4n, 5n];
      const usd = await Promise.all(lengths.map((l) => read("yearlyUsdByLength", [l])));
      const def = await read("defaultYearlyUsd");
      const extra = await read("extraUsdAfterTwo");
      const max = await read("maxPerWallet");
      await wait(await sendTx({ to: next, data: encodeFunctionData({ abi: C, functionName: "setYearlyPrices", args: [lengths, usd, def] }) }));
      await wait(await sendTx({ to: next, data: encodeFunctionData({ abi: C, functionName: "setWalletRules", args: [extra, max] }) }));
    });
    await step("enable", async () => {
      await wait(await sendTx({ to: live!.registrar, data: encodeFunctionData({ abi: R, functionName: "setController", args: [next, true] }) }));
    });
    await step("disable", async () => {
      await wait(await sendTx({ to: live!.registrar, data: encodeFunctionData({ abi: R, functionName: "setController", args: [live!.controller, false] }) }));
    });
    if (live.market) {
      await step("market", async () => {
        const M = artifacts.NameMarket.abi;
        const bps = (await rpcClient.readContract({ address: live!.market!, abi: M, functionName: "feeBps" })) as bigint;
        await wait(await sendTx({ to: live!.market!, data: encodeFunctionData({ abi: M, functionName: "setFee", args: [getAddress(team), bps] }) }));
      });
    }
    showFeesDone(next);
  } catch (e) {
    setError(errText(e) + " — klik tombolnya lagi untuk melanjutkan dari langkah terakhir.");
  } finally {
    btn.disabled = false;
  }
}

async function checkMarket() {
  const status = $("market-status");
  let addr = live?.market;
  try {
    addr = addr ?? (localStorage.getItem(marketKey()) as Address | null) ?? undefined;
  } catch {}
  if (addr && (await exists(addr))) {
    status.textContent = "Marketplace sudah terpasang.";
    $("market-address").textContent = addr;
    show("market-done", !live?.market);
    return;
  }
  if (live?.owner && live.owner.toLowerCase() !== account!.toLowerCase()) {
    status.textContent = `Hubungkan wallet admin (${live.owner.slice(0, 6)}…${live.owner.slice(-4)}) untuk memasang marketplace.`;
    return;
  }
  status.textContent =
    "Belum terpasang. Pemilik nama bisa menjual namanya dengan harga dalam HYPE; 2,5% dari setiap penjualan masuk ke pembagi biaya (50% tim, 50% burn).";
  show("deploy-market");
}

async function deployMarket() {
  setError(null);
  const btn = $<HTMLButtonElement>("deploy-market");
  btn.disabled = true;
  btn.textContent = "Konfirmasi di wallet…";
  try {
    await ensureChain();
    const a = artifacts.NameMarket;
    const hash = await sendTx({ data: encodeDeployData({ abi: a.abi, bytecode: a.bytecode, args: [account, live!.registrar, live!.splitter, 250n] }) });
    const r = await pub().waitForTransactionReceipt({ hash });
    if (r.status !== "success" || !r.contractAddress) throw new Error("Deploy marketplace gagal");
    try {
      localStorage.setItem(marketKey(), r.contractAddress);
    } catch {}
    show("deploy-market", false);
    $("market-status").textContent = "Marketplace sudah terpasang.";
    $("market-address").textContent = r.contractAddress;
    show("market-done");
  } catch (e) {
    setError(errText(e));
  } finally {
    btn.disabled = false;
    btn.textContent = "Pasang marketplace (1 transaksi)";
  }
}

async function boot() {
  artifacts = await (await fetch("artifacts.json")).json();
  try {
    const params = new URLSearchParams(location.search);
    const url = params.get("deployment") || "../lib/deployment.json";
    const r = await fetch(url);
    if (r.ok) live = await r.json();
  } catch {}
  $("deploy-market").addEventListener("click", deployMarket);
  $("prices-btn").addEventListener("click", savePrices);
  $("fees-btn").addEventListener("click", switchFees);
  $("reset-btn").addEventListener("click", resetNames);
  $("reset-copy").addEventListener("click", async () => {
    const t = $<HTMLTextAreaElement>("reset-result");
    try {
      await navigator.clipboard.writeText(t.value);
    } catch {
      t.select();
      document.execCommand("copy");
    }
    $("reset-copy").textContent = "Tersalin ✓";
  });
  $("connect").addEventListener("click", connect);
  $("deploy").addEventListener("click", deploy);
  $("copy").addEventListener("click", copyResult);
  $("price-update-btn").addEventListener("click", updatePrice);
  $("show-done").addEventListener("click", (e) => {
    e.preventDefault();
    if (account && saved().wire) showResult();
  });
  $("connect").removeAttribute("disabled");
}

boot().catch((e) => setError(errText(e)));
