#!/usr/bin/env node
// Measures wall-clock time of `codegen generate --dry-run` for the main profiles.
// Requires `npm run build` first. Usage: npm run bench [-- --iterations <n>]
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "packages", "cli", "dist", "index.js");

const iterationsFlag = process.argv.indexOf("--iterations");
const iterations =
  iterationsFlag >= 0 ? Number(process.argv[iterationsFlag + 1]) : 15;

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
  [
    "nestjs-clean-architecture-multimodule",
    "examples/nestjs-wallet-service/model.yaml",
    [],
  ],
];

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

console.log(`iterations: ${iterations}`);
for (const [profile, model, extra, rawArgs] of cases) {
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
  const label = `${profile}${extra.length > 0 ? ` ${extra.join(" ")}` : ""}`;
  console.log(
    `${label.padEnd(62)} median ${median(samples).toFixed(1)} ms  min ${Math.min(...samples).toFixed(1)} ms`,
  );
}
