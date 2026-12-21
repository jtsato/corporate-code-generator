#!/usr/bin/env node
// Summarizes the per-shard Stryker JSON reports of the mutation workflow
// (ADR-133) as a markdown table: one row per shard plus the total. The gate is
// each shard's own break threshold; this summary is information only.
// Usage: node scripts/mutation-summary.mjs <dir>
// <dir> holds one folder per downloaded artifact, `mutation-report-<shard>`,
// each containing the `mutation.json` written by Stryker's json reporter.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readShards } from "./mutation-shard.mjs";

const COUNTED = ["Killed", "Timeout", "Survived", "NoCoverage"];

// Counts the mutants of a mutation-testing-elements report. Errors, ignored
// and pending mutants are left out of the score, as Stryker does.
export function summarize(report) {
  const counts = { Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0, total: 0 };
  for (const file of Object.values(report.files)) {
    for (const mutant of file.mutants) {
      counts.total += 1;
      if (COUNTED.includes(mutant.status)) {
        counts[mutant.status] += 1;
      }
    }
  }
  return counts;
}

// Stryker's score counts timeouts as detected; QUALITY-GATES also reports the
// score with timeouts counted as undetected, which is what `break` is set from.
export function scores(counts) {
  const valid = counts.Killed + counts.Timeout + counts.Survived + counts.NoCoverage;
  if (valid === 0) {
    return { score: undefined, scoreWithoutTimeouts: undefined };
  }
  return {
    score: ((counts.Killed + counts.Timeout) / valid) * 100,
    scoreWithoutTimeouts: (counts.Killed / valid) * 100,
  };
}

function percent(value) {
  return value === undefined ? "n/a" : `${value.toFixed(2)}%`;
}

function row(name, counts) {
  const { score, scoreWithoutTimeouts } = scores(counts);
  return `| ${name} | ${counts.total} | ${counts.Killed} | ${counts.Timeout} | ${counts.Survived} | ${counts.NoCoverage} | ${percent(score)} | ${percent(scoreWithoutTimeouts)} |`;
}

export function renderSummary(reportsByShard) {
  const lines = [
    "## Mutation testing by layer",
    "",
    "| Shard | Mutants | Killed | Timeout | Survived | No coverage | Score | Score, timeouts undetected |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  const total = { Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0, total: 0 };
  let missing = 0;
  for (const [shard, report] of reportsByShard) {
    if (report === undefined) {
      missing += 1;
      lines.push(`| ${shard} | no report | | | | | | |`);
      continue;
    }
    const counts = summarize(report);
    for (const key of Object.keys(total)) {
      total[key] += counts[key];
    }
    lines.push(row(shard, counts));
  }
  lines.push(row(missing === 0 ? "**Total**" : `**Total (${missing} shard(s) without a report)**`, total));
  return `${lines.join("\n")}\n`;
}

function main(directory) {
  if (directory === undefined) {
    console.error("Usage: node scripts/mutation-summary.mjs <dir>");
    return 2;
  }
  const reportsByShard = readShards().map((shard) => {
    const file = join(directory, `mutation-report-${shard.id}`, "mutation.json");
    return [shard.id, existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined];
  });
  process.stdout.write(renderSummary(reportsByShard));
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv[2]);
}
