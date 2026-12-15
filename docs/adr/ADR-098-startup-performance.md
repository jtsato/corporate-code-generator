# ADR-098 — Start-up and Generation Performance

## Status

Accepted — round 2, item B.

## Context

Every CLI invocation is a fresh process, so wall-clock time is dominated by
work done before any model is read: loading modules, compiling the model JSON
schema with Ajv, and compiling the Nunjucks templates of the selected pack. A
CPU profile recorded earlier (see
[CURRENT-STATE.md](../project/CURRENT-STATE.md)) attributed about 94 ms of a
330 ms `java-spring-clean-multimodule` run to Nunjucks compilation and most of
the rest to module loading and `ajv`.

Each sub-item below was measured against the measurement immediately before it
and kept only if the median of at least one case improved by 10% or more.
`npm run bench` runs `codegen` as a child process per sample, 15 iterations
after one untimed warm-up, `--dry-run` for generation. The benchmark gained two
cases for this work, `validate examples/wallet-service/model.yaml` and
`--help`.

## Decision

### B2a — Standalone Ajv validator

The JSON schema stays the source of truth. `npm run generate:schema-validator`
(`packages/core/scripts/generate-schema-validator.mjs`) compiles it with
`Ajv2020` using the same options the runtime used (`allErrors: true`,
`strict: true`) plus Ajv's standalone code generation, and writes the committed
file `packages/core/src/schema/1.0/model.schema.validator.ts`. Ajv emits
`require("ajv/dist/runtime/...")` even for ESM output, so the script hoists
each into a static `import` and fails if any other `require(` remains.

`SchemaValidator` now receives the compiled function and no longer imports
Ajv at run time (only the type `ErrorObject`); the generated file imports just
the small `ucs2length` runtime helper. `ModelSchemaRegistry.getValidator(version)`
returns the precompiled validator and throws `UnsupportedSchemaVersionError`
for an unknown version; `get(version)` still returns the schema object.

A stale generated file is a correctness risk, so
`packages/core/tests/ModelSchemaValidator.drift.test.ts` asserts that
regenerating produces the committed file byte for byte (EOL-normalised) and
that the standalone validator reports errors deep-equal to a runtime-compiled
Ajv for a valid model and nine invalid documents (missing required, wrong
type, unknown property, empty string for `minLength`, bad enum, nested entity
error, empty array, wrong constant, non-object). The generated file is
excluded from coverage and mutation testing.

### B2b — Lazy command loading

`packages/cli/src/index.ts` imports `GenerateCommand` and `ValidateCommand`
with `await import(...)` inside `executeGenerate` and `executeValidate`, so
`--help`, usage errors and unknown commands never load Core, the adapters or
the template engine. Adapters are deliberately not lazy-loaded per profile:
that would put selection logic in the loading mechanism.

### B1 — Precompiled Nunjucks templates with a content-validated fallback

The `.njk` files remain the source of truth and nothing precompiled is
committed. `npm run build` ends with
`packages/template-engine-nunjucks/scripts/precompile-templates.mjs`, which
compiles every `.njk` of every pack under `template-packs/` with the
environment options the engine uses (`NUNJUCKS_ENVIRONMENT_OPTIONS`, shared)
and writes `packages/template-engine-nunjucks/dist/precompiled/<pack>.js`, an
ES module mapping a key to a factory returning the compiled template. Keys and
output are sorted, so the output is deterministic for a given checkout path.

The key is `absoluteTemplatePath + "\0" + sha256(UTF-8 content)`, with the path
computed as `FileSystemLoader` does (`path.resolve(searchPath, name)`).
`PrecompiledFileSystemLoader` extends `nunjucks.FileSystemLoader`: it calls the
base `getSource` (so search order, existence rules and file reading are
unchanged), hashes the source it just read and, only on a key hit, returns the
precompiled code in place of the source. A template that was edited after the
build, a template outside the precompiled set, or a missing module all fall
back to normal compilation, so a stale build output cannot change what is
generated. There are no new environment variables or switches.

`NunjucksTemplateEngine` keeps its synchronous constructor. On first render it
imports, once, `./precompiled/<basename(directory)>.js` for each template
directory (per pack, so a NestJS run does not load Java templates) and ignores
a module that does not exist.

## Rejected options

- Caching compiled templates only per run: already done; it measured within
  noise because cost is per process (see CURRENT-STATE).
- Committing precompiled templates: duplicates the source of truth and can go
  stale silently.
- Environment switch to disable precompiled templates: the content hash makes
  stale output harmless, so a switch adds surface without protecting anything.
- Lazy loading adapters or producers per profile: not pursued; it would couple
  loading to profile selection and was not needed to reach the numbers below.

## Measured results

Median wall-clock in ms, `npm run bench -- --iterations 15`, one idle machine,
each column measured immediately after the change in its heading.

| Case | Before (after ADR-097) | B2a | B2b | B1 |
| --- | ---: | ---: | ---: | ---: |
| validate | 194.5 | 143.2 | 96.4 | 92.1 |
| --help | 160.8 | 134.4 | 41.9 | 41.1 |
| java-spring-clean | 207.9 | 159.5 | 161.2 | 151.0 |
| java-spring-clean-multimodule | 335.0 | 301.7 | 300.7 | 229.3 |
| nestjs-clean-architecture | 287.1 | 248.1 | 241.6 | 193.5 |
| nestjs typeorm | 286.0 | 248.6 | 243.8 | 196.8 |
| nestjs multimodule | 295.3 | 270.3 | 260.7 | 214.8 |

> Note: the `nestjs multimodule` case is historical. That profile was removed by [ADR-099](ADR-099-remove-nestjs-multimodule-variant.md) and is no longer in `npm run bench`.

All three sub-items passed the 10% gate on at least one case (B2a: `validate`
-26%; B2b: `--help` -69%; B1: `java-spring-clean-multimodule` -24%).

## Consequences

- Precompiled keys embed the absolute template path. If the runtime path differs from the build path, for example by Windows drive-letter case, every lookup misses and templates compile from source: output is unchanged, only the speed-up is lost.
- Because commands are imported lazily, a failure to load a command module is reported through the CLI's usage-error path (`CLI001`) instead of crashing at start-up.

- Changing `model.schema.json` requires `npm run generate:schema-validator`;
  the drift test and a `git diff --exit-code` after the generator catch a
  forgotten regeneration.
- `npm run build` now also precompiles templates; `dist/precompiled` is build
  output and is rebuilt from scratch on each build.
- Precompiled keys embed the absolute template path, so a checkout moved after
  a build simply misses and compiles from source.
- Generated output is unchanged: goldens and template packs are untouched.
