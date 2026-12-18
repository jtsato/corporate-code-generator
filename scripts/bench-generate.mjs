#!/usr/bin/env node
// Measures cold CLI wall-clock time; --batch compares the Java case with the
// real NDJSON protocol in one long-lived process.
// Requires `npm run build` first. Usage: npm run bench [-- --batch] [-- --iterations <n>]
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { createInterface } from "node:readline";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "packages", "cli", "dist", "index.js");

const iterationsFlag = process.argv.indexOf("--iterations");
const iterations =
  iterationsFlag >= 0 ? Number(process.argv[iterationsFlag + 1]) : 15;
const compareBatch = process.argv.includes("--batch");

if (!Number.isInteger(iterations) || iterations < 1) {
  console.error("--iterations must be a positive integer");
  process.exit(1);
}

if (!existsSync(cli)) {
  console.error(`CLI not built at ${cli}. Run 'npm run build' first.`);
  process.exit(1);
}

// Each case is [profile, model, extra args, optional raw argv override].
const cases = [
  ["validate", "examples/wallet-service/model.yaml", [], ["validate", "examples/wallet-service/model.yaml"]],
  ["--help", "", [], ["--help"]],
  ["java-spring-clean", "examples/wallet-service/model.yaml", []],
  ["java-spring-clean-multimodule", "examples/wallet-service/model.yaml", []],
  ["nestjs-clean-architecture", "examples/nestjs-wallet-service/model.yaml", []],
  [
    "nestjs-clean-architecture",
    "examples/nestjs-wallet-service/model.yaml",
    ["--option", "persistence=typeorm"],
  ],
];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

function measureCold([profile, model, extra, rawArgs]) {
  const args = rawArgs
    ? [cli, ...rawArgs]
    : [cli, "generate", model, "--profile", profile, ...extra, "--dry-run"];
  const samples = [];
  // One untimed warm-up run so filesystem caches do not skew the first sample.
  for (let index = 0; index <= iterations; index += 1) {
    const start = performance.now();
    const result = spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
    const elapsed = performance.now() - start;
    if (result.status !== 0) {
      console.error(`${profile} failed:\n${result.stderr}`);
      process.exit(1);
    }
    if (index > 0) samples.push(elapsed);
  }
  return samples;
}

async function measureBatch([profile, model, extra]) {
  const child = spawn(process.execPath, [cli, "batch"], { cwd: root });
  let stderr = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
  const lines = createInterface({ input: child.stdout });
  const responses = lines[Symbol.asyncIterator]();
  const closed = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  const samples = [];
  for (let index = 0; index <= iterations; index += 1) {
    const id = `sample-${index}`;
    const args = ["generate", model, "--profile", profile, ...extra, "--dry-run"];
    const start = performance.now();
    child.stdin.write(`${JSON.stringify({ id, args })}\n`);
    const responseLine = await responses.next();
    const elapsed = performance.now() - start;
    if (responseLine.done) throw new Error(`Batch process ended before response ${id}: ${stderr}`);
    const response = JSON.parse(responseLine.value);
    if (response.id !== id || response.ok !== true || response.summary.operations !== response.operations.length) {
      throw new Error(`Unexpected batch response for ${id}: ${responseLine.value}`);
    }
    if (index > 0) samples.push(elapsed);
  }
  child.stdin.end();
  const exitCode = await closed;
  if (exitCode !== 0) throw new Error(`Batch process exited ${exitCode}: ${stderr}`);
  return samples;
}

console.log(`iterations: ${iterations}`);
if (compareBatch) {
  const target = cases.find(([profile]) => profile === "java-spring-clean-multimodule");
  const cold = measureCold(target);
  const batch = await measureBatch(target);
  console.log(`java-spring-clean-multimodule cold median ${median(cold).toFixed(1)} ms  min ${Math.min(...cold).toFixed(1)} ms`);
  console.log(`java-spring-clean-multimodule batch median ${median(batch).toFixed(1)} ms  min ${Math.min(...batch).toFixed(1)} ms`);
  console.log(`batch speedup ${ (median(cold) / median(batch)).toFixed(2) }x`);
} else {
  for (const item of cases) {
    const [profile, , extra] = item;
    const samples = measureCold(item);
    const label = `${profile}${extra.length > 0 ? ` ${extra.join(" ")}` : ""}`;
    console.log(
      `${label.padEnd(62)} median ${median(samples).toFixed(1)} ms  min ${Math.min(...samples).toFixed(1)} ms`,
    );
  }
}
