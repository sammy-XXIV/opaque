import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BUILD_DIR = path.join(ROOT, "build");
const VERIFIERS_DIR = path.resolve(ROOT, "..", "contracts", "src", "verifiers");
const WEB_ZK_DIR = path.resolve(ROOT, "..", "web", "public", "zk");

fs.mkdirSync(BUILD_DIR, { recursive: true });
fs.mkdirSync(VERIFIERS_DIR, { recursive: true });
fs.mkdirSync(WEB_ZK_DIR, { recursive: true });

const PTAU_FINAL = path.join(BUILD_DIR, "pot14_final.ptau");

async function ensurePtau() {
  if (fs.existsSync(PTAU_FINAL)) {
    console.log("[ptau] Using existing pot14_final.ptau");
    return;
  }
  const ptau0 = path.join(BUILD_DIR, "pot14_0000.ptau");
  const ptau1 = path.join(BUILD_DIR, "pot14_0001.ptau");
  console.log("[ptau] Generating BN254 Powers of Tau (2^14)...");
  await snarkjs.powersOfTau.newAccumulator(
    await snarkjs.curves.getCurveFromName("bn128"),
    14,
    ptau0
  );
  await snarkjs.powersOfTau.contribute(ptau0, ptau1, "Opaque Dev Setup", "opaque-entropy-2026");
  await snarkjs.powersOfTau.preparePhase2(ptau1, PTAU_FINAL);
  fs.rmSync(ptau0, { force: true });
  fs.rmSync(ptau1, { force: true });
  console.log("[ptau] pot14_final.ptau ready.");
}

async function buildCircuit(name) {
  const circomFile = path.join(ROOT, `${name}.circom`);
  console.log(`\n[circom] Compiling ${name}.circom...`);
  execSync(`pnpm exec circom2 "${circomFile}" --r1cs --wasm --sym -o "${BUILD_DIR}"`, {
    cwd: ROOT,
    stdio: "inherit",
  });

  const r1csFile = path.join(BUILD_DIR, `${name}.r1cs`);
  const zkey0 = path.join(BUILD_DIR, `${name}_0000.zkey`);
  const zkeyFinal = path.join(BUILD_DIR, `${name}_final.zkey`);
  const vkeyFile = path.join(BUILD_DIR, `${name}_vkey.json`);

  console.log(`[groth16] Running setup for ${name}...`);
  await snarkjs.zKey.newZKey(r1csFile, PTAU_FINAL, zkey0);
  await snarkjs.zKey.contribute(zkey0, zkeyFinal, `Opaque ${name}`, `opaque-${name}-2026`);
  fs.rmSync(zkey0, { force: true });

  const vKey = await snarkjs.zKey.exportVerificationKey(zkeyFinal);
  fs.writeFileSync(vkeyFile, JSON.stringify(vKey, null, 2));

  // Export Solidity verifier with unique contract name
  const solTemplate = fs.readFileSync(
    path.join(ROOT, "node_modules", "snarkjs", "templates", "verifier_groth16.sol.ejs"),
    "utf8"
  );
  const rawSol = await snarkjs.zKey.exportSolidityVerifier(zkeyFinal, { groth16: solTemplate });
  const renamedSol = rawSol.replace(/contract Groth16Verifier/g, `contract ${name}Verifier`);
  const solPath = path.join(VERIFIERS_DIR, `${name}Verifier.sol`);
  fs.writeFileSync(solPath, renamedSol);
  console.log(`[sol] Exported ${solPath}`);

  // Copy browser artifacts to web/public/zk/
  const wasmSrc = path.join(BUILD_DIR, `${name}_js`, `${name}.wasm`);
  fs.copyFileSync(wasmSrc, path.join(WEB_ZK_DIR, `${name}.wasm`));
  fs.copyFileSync(zkeyFinal, path.join(WEB_ZK_DIR, `${name}_final.zkey`));
  fs.copyFileSync(vkeyFile, path.join(WEB_ZK_DIR, `${name}_vkey.json`));
  console.log(`[web] Copied browser proving artifacts for ${name} to web/public/zk/`);
}

async function main() {
  await ensurePtau();
  await buildCircuit("TrackRecord");
  await buildCircuit("NoteWithdraw");
  console.log("\nAll circuits compiled and exported successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
