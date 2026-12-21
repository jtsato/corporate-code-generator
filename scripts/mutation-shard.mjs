#!/usr/bin/env node
// Runs Stryker on one generator layer (ADR-133). The shards live in
// scripts/mutation-shards.json; stryker.config.json still supplies the test
// runner, reporters and thresholds, so every shard fails below the same break.
// Usage: npm run mutation:shard -- <id> [stryker options...]  run one shard
//        (extra options, such as --incremental, are passed to `stryker run`)
//        npm run mutation:shard -- --list  print the shard ids as JSON
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function readShards() {
  const file = JSON.parse(readFileSync(join(root, "scripts", "mutation-shards.json"), "utf8"));
  return file.shards;
}

// Only '<dir>/**/*<suffix>' globs, optionally negated, are supported, which is
// all the shards need and keeps ownership checkable without a glob library.
function parseGlob(glob) {
  const negated = glob.startsWith("!");
  const body = negated ? glob.slice(1) : glob;
  const match = /^(.+)\/\*\*\/\*([^*/]*)$/.exec(body);
  if (match === null) {
    throw new Error(`Unsupported mutation shard glob '${glob}'.`);
  }
  return { negated, directory: `${match[1]}/`, suffix: match[2] };
}

function matches(glob, file) {
  return file.startsWith(glob.directory) && file.endsWith(glob.suffix);
}

// True when the shard mutates the repository-relative, slash-separated path.
export function shardOwns(shard, file) {
  const globs = shard.mutate.map(parseGlob);
  const included = globs.some((glob) => !glob.negated && matches(glob, file));
  const excluded = globs.some((glob) => glob.negated && matches(glob, file));
  return included && !excluded;
}

function main(argument, strykerOptions) {
  const shards = readShards();
  if (argument === "--list") {
    console.log(JSON.stringify(shards.map((shard) => shard.id)));
    return 0;
  }
  const shard = shards.find((candidate) => candidate.id === argument);
  if (shard === undefined) {
    console.error(`Unknown mutation shard '${argument ?? ""}'. Known: ${shards.map((candidate) => candidate.id).join(", ")}.`);
    return 2;
  }
  shard.mutate.forEach(parseGlob);
  const stryker = join(root, "node_modules", "@stryker-mutator", "core", "bin", "stryker.js");
  const result = spawnSync(process.execPath, [stryker, "run", "--mutate", shard.mutate.join(","), ...strykerOptions], {
    cwd: root,
    stdio: "inherit",
  });
  if (result.error !== undefined) {
    throw result.error;
  }
  return result.status ?? 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv[2], process.argv.slice(3));
}
