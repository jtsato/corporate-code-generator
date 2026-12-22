# ADR-133: Generator mutation testing sharded by layer

## Status

Accepted.

## Context

The weekly `mutation-testing.yml` workflow ran Stryker over every `packages/*/src/**/*.ts` file in one job bounded by `timeout-minutes: 120`. The mutant count grew from 7,256 to 13,249 as the Golden Paths grew, and run 50802011595 (commit `513a599`, 2026-12-21) was cancelled by the job timeout after testing 7,503 of 13,249 mutants (48%), with no report. A single job no longer fits, and every new capability adds mutants.

Raising the timeout would only delay the same failure, slow the feedback and leave one long, fragile job. A single overall score also hides weak packages: `file-writer-node` and `template-engine-nunjucks` were below the break threshold on their own while the overall score passed.

## Decision

- Mutation testing runs as one matrix job per generator layer, in parallel, each bounded by the same 120 minutes. The shards are declared once, in `scripts/mutation-shards.json`:
  - `core`: `packages/core/src`, without the generated schema validator;
  - `java-generation-core`, `java-generation-configuration` and `java-generation-other`: the Java adapter producers in `packages/adapter-java/src/generation`, split into the multimodule Core producer, the multimodule Configuration producer and the other producers;
  - `java-model`: the rest of the Java adapter (model, rules, transformers, validation, naming, types);
  - `dotnet`: `packages/adapter-dotnet/src`;
  - `nestjs`: `packages/adapter-nestjs/src`;
  - `platform`: the CLI, the Nunjucks template engine and the Node file writer.
- `npm run mutation:shard -- <id>` (`scripts/mutation-shard.mjs`) runs Stryker with the shard's `mutate` globs and everything else from `stryker.config.json`, so every shard enforces the same thresholds, `break` 85 included. A shard below `break` fails its own job; `fail-fast` is off, so the other shards still report.
- `break` stays at 85 for every shard (decision of 2026-12-21). The former ratchet, raising `break` to the overall score with timeouts counted as undetected, does not apply to shards; raising `break` is a separate decision, and lowering it to make a change pass is never allowed.
- The golden-tree integration tests generate inside the test body, one test per tree, not in `beforeAll`. Stryker attributes per-test coverage only to code that runs inside a test; code reached from a hook counts as static, and each static mutant reruns the whole suite instead of its covering tests. Measured on 2026-12-21 for `Pluralize.ts` and `ProfileLoader.ts` (355 mutants, same machine): static mutants 83% to 25%, timeouts 131 to 61, run time 6 min 36 s to 3 min 50 s. The comparisons themselves are unchanged; the per-module tests became loop iterations of the tree's single test. The same applies to calls made while tests are collected, at module or `describe` level.
- A timeout counts as detected, so a mutant too slow to finish can hide a survivor, and static mutants are the usual case. Measured on 2026-12-22 for `java-model`: rerunning the lines of its 162 timed-out mutants with `timeoutMS` 60,000 found 52 survivors. Moving collection-time calls inside tests and killing the killable ones left 8 timeouts in an uncached local run. Treat a score with many timeouts as an upper bound.
- Each shard runs in Stryker's incremental mode (`--incremental`, one `reports/stryker-incremental/<shard>.json` per shard) kept in the GitHub Actions cache. Stryker reuses the result of every mutant whose source and covering tests are unchanged. It does not see templates, goldens, profiles, fixtures, examples or configuration, so their hash is part of the cache key and any change to them reruns the shard from scratch. A manual dispatch with `full: true` ignores the cache (`--force`); a cache evicted after seven days unused also yields a full run. Measured locally on the `platform` shard: 1 min 19 s from scratch, 21 s with every result reused.
- A test checks that every mutated source file belongs to exactly one shard, so a new package or folder cannot silently drop out of mutation testing.
- A final job collects each shard's `mutation.json` and writes a per-shard and total table to the workflow summary (`scripts/mutation-summary.mjs`), with timeouts counted both as detected and as undetected. The total is information; the gate is each shard's `break`.
- `npm run mutation` still runs every shard in one local process.

## Consequences

The workflow fits in its time bound again and finishes in roughly the time of its largest shard. Each layer must reach `break` on its own, which is stricter than the overall score: a layer that was carried by the others now fails visibly and becomes mutation debt to pay, not a reason to lower a threshold. Every job repeats the dependency install and Stryker's initial test run, which is cheap next to the mutants. When a shard approaches the bound, it is split further in `scripts/mutation-shards.json`; the partition test keeps the split complete. The first sharded run (50829102015, 2026-12-21) did exactly that: the single `java-generation` shard (4,300 mutants) was cancelled by the 120-minute bound at 90%, so it was split into the three producer shards above, while the other shards finished in 5 to 112 minutes.
