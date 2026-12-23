# Current State

Verification date: 2026-12-21
Baseline commit: `477d3c5` (`477d3c5080af5bad0ed10d3e093fb3939ca75172`)

The Release 3 audit is committed in `ad44dff`; the safe cleanup merge is committed in `477d3c5`. The worktree was clean at verification.

This document centralizes current measured facts. Architecture intent and future work are documented separately in the [Solution Specification](../SOLUTION-SPECIFICATION.md), [Generated Java Reference Architecture](../target-architecture/REFERENCE-ARCHITECTURE.md), [Capability Taxonomy](../target-architecture/CAPABILITY-TAXONOMY.md), and [Roadmap](../../ROADMAP.md).

## Commands used for the baseline

Measured dry-run command shape:

```bash
node packages/cli/dist/index.js generate examples/wallet-service/model.yaml --profile <profile> [--module <module>] --dry-run
```

Build command used for the baseline:

```bash
npm run build
```

## Measured facts

### Model schema versions

The registry supports schema versions `1.0` and `1.1`. Schema 1.1 validates `many-to-one` relationships and explicit entity plurals; plural naming is shared by schema 1.0 and 1.1 (ADR-126). `java-spring-clean-multimodule` generates relationships when `core`, `entrypoints-rest`, `infra-database` and `configuration` are selected ([Relationships](#relationships-many-to-one-java-multimodule)); `dotnet-clean-architecture` generates them, with `persistence=memory` and `persistence=efcore`, when `core`, `infra-persistence`, `web-api` and `bootstrap` are selected (ADR-134, ADR-135; [milestone 8.26](#milestone-826-validation)); every other profile and any partial selection is rejected with `GEN001` before the adapter runs (ADR-131). Schema 1.0 itself remains unchanged.

### Profiles, versions, and modules

| Profile | Version | Language | Language version | Framework | Modules |
| --- | --- | --- | --- | --- | --- |
| `java-spring-clean` | `0.1.0` | Java | `25` | Spring Boot | `build`, `domain`, `application`, `bootstrap`, `api-rest` |
| `java-spring-clean-multimodule` | `0.1.0` | Java | `25` | Spring Boot | `build`, `core`, `entrypoints-rest`, `infra-database`, `configuration` |
| `nestjs-clean-architecture` | `0.1.0` | TypeScript | `5.9` | NestJS | `build`, `core`, `infra-persistence`, `web-api`, `bootstrap` |
| `dotnet-clean-architecture` | `0.1.0` | C# | `14` | ASP.NET Core | `build`, `core`, `infra-persistence`, `web-api`, `bootstrap` |

Single-module dependencies:

- `application` requires `domain`.
- `bootstrap` requires `application`.
- `api-rest` requires `application`.

Multi-module dependencies:

- `entrypoints-rest` requires `core`.
- `infra-database` requires `core`.
- `configuration` requires `build`, `core`, `entrypoints-rest`, and `infra-database`.

NestJS dependencies:

- `infra-persistence` requires `core`.
- `web-api` requires `core`.
- `bootstrap` requires `core`, `infra-persistence`, and `web-api`.

.NET `infra-persistence` and `web-api` require `core`; `bootstrap` requires `core`, `infra-persistence` and `web-api`; modules `build` and `core` require nothing; a `core` selection alone produces no build file (no `global.json`, `nuget.config` or solution) and does not build.

### Dry-run counts

| Profile and selection | Dry-run count |
| --- | ---: |
| `java-spring-clean --module domain` | 1 CREATE |
| `java-spring-clean` full profile | 6 CREATE |
| `java-spring-clean-multimodule` full profile | 168 CREATE |
| `java-spring-clean-multimodule --module build` | 14 CREATE |
| `java-spring-clean-multimodule --module core` | 65 CREATE |
| `java-spring-clean-multimodule --module entrypoints-rest` | 90 CREATE |
| `java-spring-clean-multimodule --module infra-database` | 87 CREATE |
| `java-spring-clean-multimodule --module configuration` | 168 CREATE |
| `java-spring-clean-multimodule --module build --module core` | 79 CREATE |
| `java-spring-clean-multimodule --module build --module configuration` | 168 CREATE |
| `nestjs-clean-architecture` full profile | 127 CREATE |
| `nestjs-clean-architecture --module build` | 16 CREATE |
| `nestjs-clean-architecture --module core` | 64 CREATE |
| `nestjs-clean-architecture --module infra-persistence` | 76 CREATE |
| `nestjs-clean-architecture --module web-api` | 93 CREATE |
| `nestjs-clean-architecture --module bootstrap` | 111 CREATE |
| `nestjs-clean-architecture --option persistence=typeorm` full profile | 129 CREATE |
| `nestjs-clean-architecture --option persistence=typeorm --module infra-persistence` | 77 CREATE |
| `nestjs-clean-architecture --option persistence=typeorm --module bootstrap` | 113 CREATE |
| `nestjs-clean-architecture` full profile, audited example | 130 CREATE |
| `nestjs-clean-architecture --option persistence=typeorm` full profile, audited example | 132 CREATE |
| `dotnet-clean-architecture` full profile | 153 CREATE |
| `dotnet-clean-architecture --option persistence=efcore` full profile | 156 CREATE |
| `dotnet-clean-architecture` full profile, audited example | 156 CREATE |
| `dotnet-clean-architecture --option persistence=efcore` full profile, audited example | 159 CREATE |
| `dotnet-clean-architecture --module build` | 10 CREATE |
| `dotnet-clean-architecture --module core` | 72 CREATE |
| `dotnet-clean-architecture --module infra-persistence` | 97 CREATE |
| `dotnet-clean-architecture --module web-api` | 108 CREATE |
| `dotnet-clean-architecture --module bootstrap` | 142 CREATE |
| `dotnet-clean-architecture --module build --module core` | 82 CREATE |
| `dotnet-clean-architecture --module build --module infra-persistence` | 107 CREATE |
| `dotnet-clean-architecture --module build --module web-api` | 118 CREATE |
| `dotnet-clean-architecture --module build --module bootstrap` | 153 CREATE |
| `dotnet-clean-architecture --option persistence=efcore --module infra-persistence` | 99 CREATE |
| `dotnet-clean-architecture` audited example: `--module build`, `--module core`, `--module infra-persistence`, `--module web-api`, `--module bootstrap` | 10, 73, 98, 109, 145 CREATE |
| `dotnet-clean-architecture --option persistence=efcore` audited example: `--module infra-persistence`, `--module bootstrap` | 100, 148 CREATE |
| `dotnet-clean-architecture --option persistence=efcore --module bootstrap` | 145 CREATE |
| `dotnet-clean-architecture` full profile, `customer-order-service` example | 254 CREATE |
| `dotnet-clean-architecture --option persistence=efcore` full profile, `customer-order-service` example | 259 CREATE |
| `dotnet-clean-architecture --module bootstrap`, `customer-order-service` example, `memory` and `efcore` | 243, 248 CREATE |

The `entrypoints-rest` and `infra-database` selections include `core` transitively. The `configuration` selection includes all required modules transitively.

The NestJS `infra-persistence` and `web-api` selections include `core` transitively. The `bootstrap` selection includes `core`, `infra-persistence`, and `web-api` transitively, but not `build`.

The rows without `--option` are the profile default, `persistence=memory`. Selecting `persistence=typeorm` adds one file to `infra-persistence` (a shared column transformer) and two to `bootstrap` (an end-to-end environment setup file, plus the transformer arriving transitively), and leaves `build`, `core` and `web-api` unchanged in count. Sixteen further files are rewritten rather than added; the exact set is asserted by `tests/smoke/nestjs-typeorm-persistence.smoke.test.ts`, and the mapper and all five gateway providers are byte-identical between the two options.

Generated NestJS artifacts match their declared module dependencies as of milestone 7.16 ([ADR-081](../adr/ADR-081-nestjs-composition-root-wiring.md)). Dependency-injection wiring is generated by `bootstrap` at `src/modules/<entity>.module.ts`, and the generated e2e specification (`test/app.e2e-spec.ts`), which imports `src/app.module`, is generated by `bootstrap` as well. Measured by resolving every relative import against the files each selection actually produces: the full profile and the standalone `--module web-api` selection each report zero unresolved imports, and no generated `web-api` file imports `src/infra/`. Before 7.16 both artifacts belonged to `web-api`, which declares `requires: [core]`, and the `web-api` selection had two unresolved imports.

### Capabilities and endpoints

Measured and documented implemented capabilities in the current Java multi-module Golden Path include:

- Maven reactor build structure.
- Core domain model, use cases, commands, ports, paging, filters, sorting model, and self-validation.
- REST entrypoints for collection reads, filtered paging, sorting, find-by-id, create, full replacement update, partial update, and delete.
- Database infrastructure with Spring Data JPA, a runtime-scoped H2 driver with a default in-memory datasource in base configuration (making the generated application runnable with no external configuration), persistence mappers, Querydsl predicates, paging adapters, and filter mapping. Production requires an explicit `SPRING_DATASOURCE_URL` with no H2 fallback and fails fast at startup if it is unset.
- Runtime create, update, and soft-delete behavior through Core and JPA, with delete exposed over REST as a non-idempotent operation. Attribute-level `unique: true` values are reusable after soft deletion through the generated active-scope constraint.
- Configuration profiles, property-driven CORS, OpenAPI, Swagger UI environment policy, i18n message bundles, global REST error handling, ArchUnit tests, JaCoCo configuration, and generated Java CI.
- Container packaging: a multi-stage `Dockerfile` (Maven builder stage, Alpine JRE runtime, non-root UID/GID 10001, `JAVA_TOOL_OPTIONS` container-aware heap sizing, `HEALTHCHECK` against `/actuator/health`), a `.dockerignore`, and a Compose file. Spring Boot Actuator is on the `configuration` classpath with only the `health` endpoint exposed over HTTP and `show-details: never`.
- Explicit i18n policy: generated `LocaleConfiguration` selects English by default, allows only `en` and `pt-BR` through `Accept-Language`, loads UTF-8 message bundles, and disables JVM system-locale fallback; generated locale tests cover Portuguese, unsupported, and missing-header negotiation.
- Generated `java-spring-clean-multimodule` projects depend on `io.github.openfeign.querydsl:querydsl-jpa:7.0` rather than `com.querydsl:querydsl-jpa:5.1.0`, which has no patched release for CVE-2024-49203. Generated Java source is unchanged, because the fork keeps the `com.querydsl.*` package names; only Maven coordinates moved, and the parent POM's property is `openfeign-querydsl.version` so that Spring Boot's own `com.querydsl:querydsl-bom` import is left alone. See [ADR-089](../adr/ADR-089-querydsl-fork-migration-for-cve-2024-49203.md).
- The NestJS Golden Path now generates framework-free Core validation exceptions and per-use-case validators, colocated Jest tests, transport-level HTTP response envelopes, zero-based pagination with `eq`/`ne` filters, deterministic collection sorting, full replacement and partial update use cases, soft delete with explicit deleted-only and restore routes, opt-in per-entity auditing, liveness/readiness endpoints, package-backed `nestjs-i18n` English/Portuguese JSON catalogs, localized validation/not-found/conflict filters, HTTP 409 uniqueness conflicts, identifier uniqueness, attribute-level uniqueness, composite uniqueness with nullish-member handling, and a generated Jest/Supertest e2e suite, plus an unconditional `.gitignore`, a model-derived `README.md`, an ESLint layer-boundary configuration, `NODE_ENV`-selected environment files with boot-time validation, environment-driven CORS, an explicit `Accept-Language` negotiation policy honouring quality weights, multi-stage container packaging with a non-root runtime and a readiness `HEALTHCHECK`, and a generated GitHub Actions workflow that lints, builds, tests, then builds and probes the container image. Its default, non-audited in-memory full-profile example emits 127 CREATE operations (129 with TypeORM, 130 audited in memory, and 132 audited with TypeORM); its Core remains free of NestJS, `nestjs-i18n`, and `class-validator` imports. Persistence is selectable through the `persistence` profile option: the default remains in memory, and `typeorm` emits TypeORM entities and repositories behind the same mapper boundary, with PostgreSQL as the configured runtime and an in-process SQLite engine for the generated suites. PostgreSQL itself has never been connected to — no container runtime or database server was available on the build machine, so every TypeORM assertion so far ran against SQLite. `DELETE` is a soft delete under both options: the row is retained and hidden from every active read, `GET /{entities}/deleted` and `GET /{entities}/deleted/{id}` expose tombstones through a dedicated `{Entity}Tombstone` model, `POST /{entities}/{id}/restore` brings one back, and a unique value is released while its row is deleted. Uniqueness remains provider-enforced rather than constraint-enforced, so nothing at the database level backs it; a soft-deleted row keeps its identifier, so creating over a tombstone is a conflict and restore is the way back. An entity may opt into `createdAt`/`updatedAt` with `audited: true`, driven by a Core clock port rather than ORM timestamp columns: creation takes one clock reading for both fields, updates supply none and the adapter preserves the stored one, and neither is accepted as request input. A model that does not declare `audited` generates exactly what it generated before, which is asserted rather than assumed. A multi-module NestJS variant (milestone 7.29) was delivered and then removed by [ADR-099](../adr/ADR-099-remove-nestjs-multimodule-variant.md): the NestJS Golden Path is the single `nestjs-clean-architecture` profile, and the [NestJS Parity Gap Plan](NESTJS-PARITY-GAP-PLAN.md) is closed.

- The .NET Golden Path now covers `memory` and `efcore` persistence, pagination/filtering/sorting, full and partial CRUD, uniqueness conflicts, health checks, localization, CORS and environment configuration, soft delete/restore, opt-in auditing, repository hygiene, container packaging, generated CI, module-boundary validation and `many-to-one` relationships. Audited output uses a Core `IClock` with a Bootstrap `TimeProvider` adapter, preserves `CreatedAt` across updates and persistence, exposes timestamps only in read responses, and leaves non-audited output byte-identical. The audited wallet example emits 156 CREATE operations in memory and 159 with EF Core; the closing audit measured 175/175 and 174/174 native tests for the audited memory and EF Core projects.

Current documented Java multi-module REST surface:

| Operation | Endpoint | State |
| --- | --- | --- |
| Collection read, filtering, paging, and sorting | `GET /wallets` | Implemented |
| Individual read | `GET /wallets/{id}` | Implemented |
| Create | `POST /wallets` | Implemented |
| Full replacement update | `PUT /wallets/{id}` | Implemented |
| Partial update | `PATCH /wallets/{id}` | Implemented |
| Delete over REST | `DELETE /wallets/{id}` | Implemented |

Current documented NestJS REST surface, measured from the generated controllers at the 2026-12-20 verification:

| Operation | Endpoint | State |
| --- | --- | --- |
| Collection read, paging, `eq`/`ne` filtering, and sorting | `GET /wallets` | Implemented at generated-profile level; final gates passed |
| Individual read | `GET /wallets/{id}` | Implemented |
| Create | `POST /wallets` | Implemented, 201 with a `Location` header |
| Liveness | `GET /health-check/live` | Implemented |
| Readiness | `GET /health-check/ready` | Implemented |
| OpenAPI UI | `GET /swagger-ui` | Implemented |
| Full replacement update | `PUT /wallets/{id}` | Implemented |
| Partial update | `PATCH /wallets/{id}` | Implemented; omitted fields remain unchanged and an empty patch returns 400 |
| Delete | `DELETE /wallets/{id}` | Implemented; soft delete retains the tombstone and returns 204; repeated delete returns 404 |
| Deleted collection | `GET /wallets/deleted` | Implemented; returns tombstones only |
| Deleted item | `GET /wallets/deleted/{id}` | Implemented; returns a tombstone or 404 |
| Restore | `POST /wallets/{id}/restore` | Implemented; restores a tombstone or returns the documented conflict/not-found response |

### Scripts, tests, and smokes

The root `package.json` declares 57 scripts:

- `typecheck`;
- `build`;
- `clean`;
- `lint` (architecture gate, [ADR-096](../adr/ADR-096-architecture-lint-gate.md));
- `test` (Vitest `unit` project);
- `test:coverage` (`unit` project with V8 coverage and ratchet thresholds);
- `test:watch`;
- `mutation` (Stryker with a break threshold of 85, see [Quality Gates](QUALITY-GATES.md#mutation-testing));
- `mutation:shard` (Stryker on one generator layer from `scripts/mutation-shards.json`, [ADR-133](../adr/ADR-133-sharded-generator-mutation-testing.md));
- `bench` (informational benchmark: `validate`, `--help` and four `generate --dry-run` profiles; `--batch` compares the real batch protocol with cold Java multi-module CLI runs);
- `generate:schema-validator` (regenerates the committed standalone model schema validator, [ADR-098](../adr/ADR-098-startup-performance.md));
- 46 smoke scripts.

`npm run build` also precompiles every pack template into `packages/template-engine-nunjucks/dist/precompiled` ([ADR-098](../adr/ADR-098-startup-performance.md)): 503 templates in 4 packs, including 189 in `dotnet-clean-architecture`, used at run time only when the template file still matches the hash it was compiled from.

The repository contains:

- 45 `*.smoke.test.ts` files directly under `tests/smoke`, of which 35 form the Vitest `toolchain` project declared in `vitest.config.ts`; `tests/smoke/support/DotNetSmokeSupport.test.ts` also declares unit tests, while the other smoke support modules do not declare tests;
- 22 files under `tests/integration`: 10 flow tests and 12 in-process golden-tree tests under `tests/integration/golden`, sharing `tests/support/GoldenGeneration.ts`;
- Core reads files only through the `FileSystemReader` port ([ADR-097](../adr/ADR-097-core-filesystem-port.md)): `packages/core/src` imports neither `node:fs` nor `node:url`, the lint gate has no deviation list, and `NodeFileSystemReader` lives in `packages/file-writer-node`. The model schema ships as `packages/core/src/schema/1.0/model.schema.json` and is emitted to `packages/core/dist/schema/1.0/`. Measured after ADR-097: 69 Vitest files and 417 tests passing; coverage Statements 94.62%, Branches 86.31%, Functions 96.61%, Lines 95.56%.
- Start-up performance ([ADR-098](../adr/ADR-098-startup-performance.md)): the model schema validator is precompiled with Ajv standalone, the CLI loads `GenerateCommand`/`ValidateCommand` lazily, and pack templates are precompiled at build time. Median ms, `npm run bench -- --iterations 15`, before (after ADR-097) / after: validate 194.5 / 92.1, --help 160.8 / 41.1, java-spring-clean 207.9 / 151.0, java-spring-clean-multimodule 335.0 / 229.3, nestjs-clean-architecture 287.1 / 193.5, nestjs typeorm 286.0 / 196.8 (a `nestjs multimodule` case, 295.3 / 214.8, was also measured and has since been removed with ADR-099). Measured after ADR-098: 71 Vitest files and 436 tests passing; coverage Statements 94.49%, Branches 86.25%, Functions 96.64%, Lines 95.42%.
- After removing the NestJS multi-module variant ([ADR-099](../adr/ADR-099-remove-nestjs-multimodule-variant.md)): `npm test` 75 Vitest files and 494 tests passing; `npm run test:coverage` Statements 97.71%, Branches 91.02%, Functions 99.82%, Lines 98.41%; precompiled templates 307 in 3 packs; `nestjs-clean-architecture` dry-run counts unchanged (127 full, 129 TypeORM, 130 audited, 132 TypeORM audited). These figures supersede the earlier test-file and test counts in the bullets that follow.
- Mutation gate: `npm run mutation` now uses `vitest.stryker.config.ts` (workspace imports aliased to `src`, package and integration tests, smokes excluded; no build needed, verified after `npm run clean`) and enforces `thresholds` `{ high: 95, low: 90, break: 85 }`. Same 7256 mutants before and after. Overall score 52.09% before, 91.23% after the Stryker config and the six golden-tree integration tests, 93.03% after the CLI argument and `TypeOrmColumnResolver` tests (6243 killed, 507 timed out, 356 survived, 150 without coverage); counting timeouts as undetected the score is 86.04%, which is what `break` is set from. Per package before / after: adapter-java 45.67 / 94.98, adapter-nestjs 59.72 / 84.34, cli 41.88 / 88.44, core 86.36 / 95.82, file-writer-node 58.62 / 58.62, template-engine-nunjucks 63.64 / 63.64. Run time 3 min 38 s before, 23 min 33 s after (initial test run 443 tests in 11 s; the cost is the 7256 mutants each re-running related tests). No inline `Stryker disable` comment, global mutator exclusion or `ignoreStatic` is used; the generated schema validator is the only excluded source. The break threshold was proven on a scoped run: `stryker run --mutate packages/file-writer-node/src/NodeFileWriter.ts` scored 56.20% and exited 1 under the `break` of 92 used for that proof, while `--mutate packages/core/src/file-plan/FilePlan.ts` scored 100% and exited 0. Measured after: 79 Vitest files and 512 tests passing; coverage Statements 97.46%, Branches 90.2%, Functions 99.83%, Lines 98.16%, with the ratchet raised to 97 / 90 / 99 / 98. After the SonarCloud fixes on branch `chore/sonar-issues` (2026-12-13): the generated schema validator is excluded from Sonar analysis in `sonar-project.properties`, the golden-tree tests declare their `describe`/`it` blocks literally, and the intentionally sequential runtime awaits carry `NOSONAR` reasons; measured 79 Vitest files and 515 tests passing, coverage Statements 97.55%, Branches 90.05%, Functions 99.83%, Lines 98.26%; goldens, precompiled template bundles and the generated validator are byte-identical.
- 5 GitHub workflow files under `.github/workflows`: the generator pipeline, one pipeline per language Golden Path (Java, NestJS, .NET) and the mutation workflow.

### Generator batch mode validation

[ADR-124](../adr/ADR-124-generator-batch-mode.md) adds `codegen batch` for serial `generate` requests over newline-delimited JSON. The response contains ordered operation metadata (`kind`, `targetPath`) and counts, never file content. Each request creates a fresh planner and template engine; the process and imported modules are reused. The one-shot CLI, File Plan validation and create-only writer remain the same. No templates, producers, profile manifests or goldens changed.

- Built CLI dry-runs for the wallet examples: Java multi-module `168` CREATE, NestJS default `127` CREATE, .NET default `153` CREATE, unchanged.
- `npm run bench -- --batch --iterations 15` measured the real Java multi-module dry-run protocol alongside a cold CLI child process, with one untimed warm-up and 15 timed requests per mode. Two initial runs on the same machine: cold/batch medians `219.4/27.9 ms` (`7.87×`) and `218.4/28.4 ms` (`7.70×`); an independent QA run measured `230.5/34.5 ms` (`6.68×`). All miss the proposed `≥8×` aspirational target; none supports a `10×` claim. The earlier `35.8 ms` in-process probe did not measure NDJSON transport and is not used as the batch result. Timing is informational, not a CI gate.
- Historical validation for the batch-mode change: `npm run typecheck`, `npm run lint`, `npm run build`, and `git diff --check` passed. Focused CLI tests passed `61/61`; that run of `npm test` passed `1367` with `1` skipped across `115` files. After the repeated-signal handler fix, coverage passed at 97.91% statements, 92.75% branches, 99.22% functions, and 98.47% lines; `npm run smoke` passed `8/8`. Signal behavior was exercised through an injected signal emitter; an OS-level signal smoke was not run. These are milestone-specific results, not the current HEAD suite inventory.

- Current HEAD `477d3c5` generator CI run `50581455361` passed: `npm test` reported `114` files, `1364` passed, and `1` skipped; coverage passed at 97.91% statements, 92.75% branches, 99.22% functions, and 98.47% lines, including the SonarCloud scan. The Java workflow `50581455394` and NestJS workflow `50581455400` also passed on HEAD. The .NET workflow did not trigger for this cleanup merge because no .NET-owned paths changed; its latest relevant successful run is `50527230451` for the Release 3 audit commit `ad44dff`.

### Maven reactor and CI

Measured/documented CI state:

- Since 2026-12-16 the CI is split into one generator pipeline and one pipeline per language, with path filters ([Quality Gates, CI workflows](QUALITY-GATES.md#ci-workflows)). The split moved the 38 smoke steps of the former single `validate` job unchanged (verified step by step, none lost or duplicated) and removed `java-multimodule-maven-smoke.yml`, whose only step duplicated the multi-module Maven smoke.
- `continuous-integration.yml` (generator) has two jobs. `validate` runs Node.js 22, `npm ci`, lint, typecheck, build, coverage and SonarCloud scan. `generator-node-compatibility` runs lint, typecheck, build and `npm test` on Node.js 24. Neither installs Java or .NET. Maven-dependent smokes are in the Vitest `toolchain` project and run in the Java workflow; NestJS structural smokes run in `npm test`/coverage. At HEAD `477d3c5`, generator CI run `50581455361` passed, including SonarCloud. Earlier Maven Central and Sonar authentication failures are historical incidents; the prior `SONAR_TOKEN` renewal warning is no longer current.
- `java-golden-paths.yml` has two jobs on Node.js 22 and Java 25: `java-spring-clean` (single-module smoke and Maven smoke) and `java-spring-clean-multimodule` (multi-module smoke and 29 Maven smoke families with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, the Maven reactor smoke among them). The Testcontainers smoke runs last with `TESTCONTAINERS_RYUK_DISABLED=true`: the runner is discarded after the job, and the reaper image was an extra anonymous Docker Hub pull that hit the pull limit on 2026-12-16. Its `postgres:18-alpine` pull then also hit the anonymous limit (`429 Too Many Requests`, run 49905740021), so the step is now preceded by `docker/login-action` (`v4.8.0`, `8aa5831fb8d48d8f76594c7ddde61ae58019f550`), which authenticates Docker Hub pulls with the repository secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` (a read-only access token). The first run after the split (2026-12-16, commit `dd52914`) passed all four pipelines, the Testcontainers smoke included, before the login was added.
- `nestjs-golden-path.yml` runs the NestJS golden smoke and the in-memory and TypeORM generated-project smokes with `CODEGEN_REQUIRE_NPM_SMOKE=true` on Node.js 22.
- `dotnet-golden-path.yml` runs the .NET golden, persistence and auditing smokes, the container smoke, the .NET solution build smoke and the .NET generated project smoke (the native-toolchain smokes with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`) on Node.js 22, with the .NET SDK installed by SHA-pinned `actions/setup-dotnet` (`v6.1.0`, `0f4a354dd5547a28c70b7853dbd95d5b67886e73`) from `tests/golden/dotnet-clean-architecture/build/global.json`. Since milestone 8.28 a second job, `dotnet-postgresql`, runs `smoke:postgresql:dotnet` against a `postgres:18-alpine` service with an authenticated pull. Since milestone 8.25 that smoke also runs the generated race tests of a relationship model, with fixed interleavings and controls of the row locks.
- `mutation-testing.yml` runs scheduled or manual mutation testing as eight parallel shard jobs by generator layer (`core`, `java-generation-core`, `java-generation-configuration`, `java-generation-other`, `java-model`, `dotnet`, `nestjs`, `platform`), each bounded by 120 minutes and each failing below `break` 85, plus a summary job that writes the per-shard and total scores to the workflow summary ([ADR-133](../adr/ADR-133-sharded-generator-mutation-testing.md)). The single-job run 50802011595 (`513a599`, 2026-12-21) was cancelled by its 120-minute timeout after 7,503 of 13,249 mutants (48%; 453 survived, 40 timed out; no report), which is what led to the split. Measured locally on 2026-12-21 before the first sharded CI run: the `platform` shard has 633 mutants and scored 80.09% (493 killed, 14 timed out, 73 survived, 53 without coverage; 77.88% with timeouts undetected) in 1 min 38 s, below `break`, mainly `NodeFileWriter.ts` (57.66%), `GenerateCommand.ts` (76.67%) and `NunjucksTemplateEngine.ts` (72.41%). This was pre-existing mutation debt that the overall score used to hide. Tests only (`packages/cli/tests/CliMutation.test.ts`, `packages/file-writer-node/tests/NodeFileWriter.mutation.test.ts`, `packages/template-engine-nunjucks/tests/NunjucksTemplateEngine.mutation.test.ts`; no production change, no exclusion) raised it to 98.89% (618 killed, 8 timed out, 7 survived, 0 without coverage) and 98.58% on an independent rerun (619 killed, 5 timed out, 9 survived) in 1 min 19 s; every file is at 96% or more. The remaining survivors are equivalent: an empty output root fails in `lstat` with the same `IO001`, the message of an internal `Error` that is discarded, an `endsWith("../")` variant observable only with POSIX separators, a redundant `typeof` guard in `CliErrorFormatter.ts`, and the `SemanticValidator.validate` call in `GenerateCommand.ts`, whose result is reproduced downstream. Unit tests: 135 files, 1706 passed, 1 skipped. First sharded CI run 50829102015 (`f8c9a5c`, before the platform tests): `core` 96.04% (1,211 mutants, 331 timed out; 68.70% with timeouts undetected) in 1 h 34 min, `java-model` 92.95% (3,233; 85.52%) in 1 h 52 min, `dotnet` 97.49% (3,353; 95.02%) in 1 h 00 min, `nestjs` 91.81% (537; 74.49%) in 15 min, `platform` 79.94% (633) in 5 min and failed as measured locally, and `java-generation` (4,300 mutants) was cancelled by the 120-minute bound at 90% (3,906 tested, 95 survived, 127 timed out), so it was split into `java-generation-core`, `java-generation-configuration` and `java-generation-other`. Total over the five reports: 8,967 mutants, 94.08% (85.58% with timeouts undetected). Timeouts dominate the `core` run time; tuning them is a follow-up. First complete sharded run 50858661414 (`a396ce6`, 2026-12-21, 1 h 29 min wall clock) passed with every shard above `break`: `core` 96.04% (1,211 mutants, 322 timed out; 69.45% with timeouts undetected) in 1 h 29 min, `java-generation-core` 98.50% (1,595; 92.10%) in 1 h 01 min, `java-generation-configuration` 96.02% (1,080; 92.31%) in 18 min, `java-generation-other` 97.17% (1,625; 95.94%) in 37 min, `java-model` 92.67% (3,233; 88.12%) in 1 h 13 min, `dotnet` 95.82% (3,353; 95.41%) in 55 min, `nestjs` 91.81% (537; 79.33%) in 10 min, `platform` 98.74% (633; 97.47%) in 4 min. Total 13,267 mutants: 11,957 killed, 720 timed out, 465 survived, 125 without coverage; 95.55% (90.13% with timeouts undetected), against 93.03% (86.04%) over 7,256 mutants at the last complete single-job run. Core debt (2026-12-21, `5bc30d3`, tests only): local `core` shard 96.04% to 98.93%, survivors 43 to 8 (all equivalent), timeouts unchanged at about 405 because 407 of 408 were static mutants. Static mutants then traced to the golden-tree tests generating in `beforeAll`; generating inside a single test per tree cut static mutants from 83% to 25%, timeouts from 131 to 61 and run time from 6 min 36 s to 3 min 50 s on `Pluralize.ts` and `ProfileLoader.ts` (355 mutants), and removed the static and timed-out mutants of `JavaSpringCleanMultimoduleBuildArtifactProducer.ts` (static 99% to 0%, timeouts 18 to 0, same 1 min 28 s). Some former timeouts now report as survivors: equivalent guards in `ProfileLoader.ts` (lines 198 and 240) whose result is discarded when validation throws. Unit tests: 143 files, 1776 passed, 1 skipped (the per-module golden tests became loop iterations of one test per tree). Run 50916368924 (`d8e277f`, 2026-12-21) is the first complete run after that golden-test change and **failed**: 1 h 04 min wall clock (1 h 29 min before), total 94.76%, with `core` 95.79% in 25 min (46 survived), `java-generation-configuration` 92.56% in 8 min (69 survived), `java-generation-other` 96.62% in 24 min, `java-generation-core` 98.12% in 60 min, `java-model` 92.12% in 64 min (205 survived), `dotnet` 96.30% in 55 min, `platform` 98.89% in 4 min, and `nestjs` 83.05% in 4 min (86 survived), below `break` 85. The new survivors had been counted as detected timeouts of static mutants; paying them down is tracked in the [Roadmap](../../ROADMAP.md#future-optional-work). The Stryker incremental mode of `d8e277f` was measured by the manual run 50927882700 on the same commit: every shard restored its cache, seven shards reused all of their results and `dotnet` reused 3,264 of 3,353 (`nestjs`: 537 of 537 reused, the same 83.05%, Stryker done in 11 s); Stryker took 11 to 32 s per shard, each shard job 21 to 49 s, and the run took 1 min 53 s of wall clock against 1 h 04 min for the full run. The `nestjs` debt was then paid with tests only, measured locally and confirmed by the incremental CI run 50950423955 (`4af71f0`, 2026-12-22: 97.02% with 519 killed, 2 timed out, 15 survived and 1 without coverage; 447 of 537 results reused; every shard passed in 6 min of wall clock): from 83.05% (429 killed, 17 timeout, 86 survived, 5 no coverage, 1 min 45 s) to 97.02% of 537 mutants (503 killed, 18 timeout, 15 survived, 1 no coverage, 1 min 35 s), through `NestJsEntityTransformer.mutation.test.ts`, `NestJsModelValidator.mutation.test.ts` and `TypeScriptNames.mutation.test.ts`. The 16 open mutants are equivalent: `compareOrdinal` (4) only sorts distinct strings by the sign of its result; the identifier guard of `NestJsEntityTransformer` (3) tests two lookups that are always undefined together; `TypeScriptNames` (4) holds optional chaining and a `??` fallback over non-empty strings, and a regex quantifier that the empty-part filter makes redundant; `TypeOrmColumnResolver` (5) has case labels whose arm only breaks, with no default. The unit suite is at 146 files, 1,801 passed and 1 skipped. The `java-generation-configuration` debt was then paid, measured locally and confirmed by the incremental CI run 50955948428 (`04dd8ab`, 2026-12-22: 98.21%, 982 of 1,060 results reused; every shard passed, `java-model` rerunning 212 mutants in 22 min 35 s most likely because the new adapter-java tests cover them, at 92.09%): the shard went from 995 killed, 0 timeouts, 69 survived and 11 without coverage (1075 mutants, 92.56%, 2 min 55 s) to 1040 killed, 1 timeout, 10 survived and 9 without coverage (1060 mutants, 98.21%, 2 min 18 s), through `JavaSpringCleanMultimoduleConfigurationArtifactProducer.mutation.test.ts` and two byte-identical simplifications of the producer (two `!== undefined` guards that `JavaImportCollector.add` already covers, and the `UUID` ternary of the HTTP deleted-query and restore imports). The 19 open mutants are 18 unreachable ones kept on purpose for diagnostics (the namespace guard, which the validator preempts; six identifier guards, which the first identifier guard preempts; the `insertUriImport` fallback, which no caller reaches) and 1 equivalent (the `uniqueGroups ?? []` default, observable only with an attribute name no model can declare). `npm test` reports 147 files, 1810 tests passed and 1 skipped. The `core` and `java-model` debts were then paid, measured locally and confirmed by the incremental CI run 50976363704 (`6fb6e5a`, 2026-12-22, every shard passed in 21 min of wall clock): `core` 96.70% (1,143 killed, 28 timed out, 36 survived, 4 without coverage; 1,160 of 1,211 results reused, Stryker done in 8 min 2 s) and `java-model` 98.32% (3,118 killed, 162 timed out, 46 survived, 10 without coverage; 3,013 of 3,336 results reused, 20 min 2 s). The `java-model` 98.32% was inflated: timeouts hid 52 survivors. A local rerun on 2026-12-22 with `timeoutMS` 60,000 of the lines holding the 162 timed-out mutants killed 102, left 8 timed out and found 52 survivors. Of the 56 mutants CI reported open, 10 were stale incremental results of static mutants (killed when rerun without the cache) and 46 stayed open, so the measured open set was 98: 37 killable, 55 equivalent and 6 kept guards. The 34 classified below are the survivors of the earlier local run; the other open mutants were not in its survivor list. Tests only then killed all 37 killable mutants, and the collection-time generator calls of three test files moved inside their tests. A local uncached run of the whole shard (concurrency 4, `timeoutMS` 60,000) measured 98.17% (3,336 mutants: 3,267 killed, 8 timed out, 52 survived, 9 without coverage; 24 min 13 s), with static mutants down from 689 in the CI report to 141 and timeouts from 162 to 8. The 61 open mutants are 6 guards (smoke requests and persistence integration) and 55 equivalents: the 10 of the deliberately kept unique-constraint seeding of `JavaRelationshipNamingPlan`; others that give the same result for any input; and others that only invalid or contrived input could distinguish (empty names, mismatched hand-built arguments, colliding entity names that file-plan validation rejects, fixture resolvers outside their contract). The 8 timeouts are in the recursive parent traversal of `createJavaRelationshipCoreRestModels` (3) and in `createJavaRelationshipHttpTestModel` (5). The uncached CI run 50997609999 (`0c58d34`, 2026-12-22, `full` input, 1 h 04 min of wall clock) confirmed it: `java-model` 98.29% in 33 min 16 s (3,252 killed, 27 timed out, 48 survived, 9 without coverage), where all 57 open mutants are among the 61 classified, the other 4 (equivalent) timed out under the default `timeoutMS`, and so did 15 that the local run killed. The other shards of that run: `core` 96.61% in 23 min 33 s (41 open: the 40 above and one former timeout, the `validator === undefined` check of `ModelSchemaRegistry` line 42, equivalent because both maps have the same keys), `java-generation-core` 97.74% in 62 min 38 s, `java-generation-configuration` 98.21% in 6 min 17 s, `java-generation-other` 96.50% in 23 min 35 s, `dotnet` 96.75% in 56 min 45 s, `nestjs` 97.02% in 3 min 46 s and `platform` 98.89% in 3 min 37 s. Total 13,353 mutants: 12,804 killed, 207 timed out, 273 survived, 69 without coverage; 97.44%. Against run 50976363704, former timeouts now report as survivors in `java-generation-core` (6), `java-generation-other` (2) and `dotnet` (1); they are not classified yet. `npm test` then reports 154 files, 1,917 tests passed and 1 skipped. `core` (tests only, `CoreShard.mutation.test.ts`): all 11 killable mutants of the 51 open in CI are killed; the other 40 are equivalent (`ProfileLoader` guards whose result is discarded once an issue is recorded, `Pluralize` bounds checks, an always-defined schema, a same-result fall-through in `SchemaVersionDetector`, an undefined id that matches nothing, a cycle slice above its sentinel, a brace-free replacement in `OutputPathResolver`, a string edge without a target) or kept defensive code (the unreachable `ModuleResolver` guard and the empty-path check of `TemplatePackLoader.isSafeTemplatePath`); equivalence was probed with 40,000 random profile documents and 20,000 random relationship graphs per mutant, with no difference. A local run scored 99.01% (1,079 killed, 120 timed out, 8 survived, 4 without coverage, 6 min 20 s), which is not comparable to CI because load-dependent timeouts hide survivors (three baseline runs showed 11, 15 and 22 survivors against 46 in CI); CI then measured 96.70% (1,171 of 1,211), as expected. `java-model` (six test files, `JavaHttpTestModels`, `JavaPersistenceTestModels`, `JavaRelationshipModels`, `JavaValidationModels`, `JavaRestControllerTestModel` and `JavaSmallModels` `.mutation.test.ts`, 91 tests, plus one byte-identical simplification in `createJavaRestControllerTestModel.ts` that tests the other relationship fields with a `filter` instead of an unused `map`): 92.09% (3,338 mutants, 264 open) to 98.95% (3,336 mutants: 3,162 killed, 139 timed out, 25 survived, 10 without coverage) in 38 min 26 s locally, and 34 open after one further test. The 34 are 7 kept diagnostic guards (smoke requests, persistence integration, and the existing-unique-constraint seeding of `JavaRelationshipNamingPlan`) and 27 equivalents (same output for literal prefixes, redundant imports, values never read, invariants guaranteed by construction, and fallbacks that only a contrived model reaches). Generated output is unchanged: golden trees clean, dry-runs 168, 171 and 248, and identical SHA-256 trees for the wallet, audited wallet, customer-order and relationship-chain models. `npm test` reports 154 files, 1,909 tests passed and 1 skipped. The `dotnet` debt was then paid with tests only (no production change), measured locally on 2026-12-22 and confirmed by CI. The CI 96.75% was inflated: a rerun with `timeoutMS` 60,000 of the lines holding its open and timed-out mutants showed that 42 of the 68 timeouts were survivors, so 151 mutants were open rather than 109. 2,150 of the shard's mutants were static: 1,208 only because of a collection-time `DotNetApplicationTransformer.transform` call in `WebApiTypeNames.test.ts`, 10 only because `DotNetArtifactProducers.test.ts` built its producers in an `it.each` table, and 932 because they run when the module is imported (production tables, which stay static). Moving the two calls inside their tests, with assertions unchanged, leaves those 932. Six `*.mutation.test.ts` files in `packages/adapter-dotnet/tests` then killed 85 mutants. A local uncached run of the whole shard (concurrency 4, `timeoutMS` 60,000) measured 98.03% (3,353 mutants: 3,287 killed, 0 timed out, 60 survived, 6 without coverage; 932 static; 25 min 16 s). The 66 open mutants are 4 guards (`requiredProductionProject` of the build producer, which is only asked for `bootstrap`) and 62 equivalents: ordinal comparators (20), values that are never read, lookups and fallbacks that cannot miss, conditions repeated downstream or always true, entity template names that satisfy both halves of the test-template predicate of the persistence producer, literal tables whose every line has both columns, and `case` labels whose arm only breaks. Some of the killed mutants are reachable only by calling a unit directly (README selections with unmet module dependencies, an unknown module id, an injected solution project map). `npm test` reports 160 files, 1,958 tests passed and 1 skipped. The uncached CI run 51056805303 (`ceb32b8`, 2026-12-22, `full` input, 1 h 05 min of wall clock) measured `dotnet` 98.12% in 36 min 29 s against 56 min 45 s before (3,277 killed, 13 timed out, 57 survived, 6 without coverage; 932 static): all 63 open mutants are among the 66 classified, the other 3 timed out under the default `timeoutMS`, and so did 10 that the local run killed. The other shards of that run: `core` 96.61% in 15 min 6 s, `java-model` 98.59% in 43 min 44 s (52 timed out; its 47 open mutants are among the 61 classified), `java-generation-core` 97.99% in 63 min 31 s (70 timed out, none of them static, so its timeouts have another cause), `java-generation-configuration` 98.21% in 8 min 25 s, `java-generation-other` 96.81% in 24 min 13 s (10 timed out), `nestjs` 97.02% in 2 min 53 s and `platform` 98.74% in 4 min 15 s. Total 13,353 mutants: 12,895 killed, 180 timed out, 216 survived, 62 without coverage; 97.92%. The timeout split still moves between runs: one former timeout now survives in `java-generation-core` (`JavaSpringCleanMultimoduleCoreArtifactProducer` line 488, not classified yet) and one in `platform` (the loader options of `NunjucksTemplateEngine` lines 30-33, which repeat the Nunjucks defaults).
- The generated Java CI (`.github/workflows/java-ci.yml`) uses Java 25,
  SHA-pinned `actions/checkout` (`v6.1.0`) and `actions/setup-java`
  (`v5.0.0`) with `fetch-depth: 0` and `cache: maven`, a `workflow_dispatch`
  trigger, `mvn -B clean verify -Dspring.profiles.active=test`, and an
  optional SonarCloud scan step guarded by `SONAR_TOKEN` secret presence
  (see [ADR-065](../adr/ADR-065-generated-ci-hardening.md)).

## Milestone 6.30 Validation

Run context: main workspace, Golden Path Java 1.0 release-readiness audit; date: 2026-08-06; baseline: `07c70dc`.

- `npm run typecheck` - passed, exit 0.
- `npm run build` - passed, exit 0.
- `npm test` - passed, 44 test files and 145 tests.
- `npm run test:coverage` - passed, exit 0; Statements 90.03%, Branches 71.22%, Functions 96.73%, Lines 91.14%.
- Dry-run selections passed with the expected counts shown in the table above before Milestone 6.31: full profile 125, Core 50, entrypoints-rest 69, infra-database 68, configuration 125, build+core 56, and build+configuration 125.
- `npm run smoke:java-multimodule` - passed.

Maven-required smokes passed with `CODEGEN_REQUIRE_MAVEN_SMOKE=true` when applicable:

- `smoke:http-delete`, `smoke:delete-runtime`, `smoke:openapi`, and `smoke:maven-reactor` - passed.

## Milestone 6.31 Validation

Run context: main workspace, REST PATCH integration; date: 2026-08-06.

- `npm run typecheck`, `npm run build`, `npm test`, and `npm run test:coverage` - passed; current Node suite: 44 test files and 146 tests; coverage Statements 90.51%, Branches 73.13%, Functions 96.81%, Lines 91.56%.
- Full-profile dry-run passed with 131 CREATE operations; Core 54, entrypoints-rest 74, infra-database 72, configuration 131, and build+core 60.
- `npm run smoke:maven-reactor:java-multimodule` - passed with Maven required; generated HTTP PATCH and OpenAPI tests were included in the full reactor.

## Milestone 6.32 Validation

Run context: main workspace, soft delete with active uniqueness; date: 2026-08-06.

- `npm run typecheck` - passed, exit 0.
- `npm run build` - passed, exit 0.
- `npm test` - passed, 44 test files and 150 tests.
- `npm run test:coverage` - passed; Statements 90.82%, Branches 74.96%, Functions 97.38%, Lines 91.81%.
- Full-profile dry-run passed with 131 CREATE operations; the artifact count remains unchanged because soft delete modifies existing persistence and generated-test artifacts.
- `npm run smoke:java-multimodule` - passed.
- `npm run smoke:maven-reactor:java-multimodule` - passed with Maven required; generated H2 tests covered physical tombstone retention, hidden reads, repeated-delete not-found, and unique-value reuse after soft delete.
- The single-module profile was not changed by this milestone.

## Milestone 6.33 Validation

Run context: main workspace, restore and deleted-only queries; date: 2026-08-06.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 44 test files and 153 tests.
- `npm run test:coverage` - passed; Statements 91.49%, Branches 75.11%, Functions 97.49%, Lines 92.46%.
- Focused Core, REST, persistence, and configuration producer tests - passed, 15 tests.
- Full generated wallet-service Maven reactor (`mvn -q test`) - passed, including generated OpenAPI, deleted-query, restore, and unique-conflict tests.
- Full-profile generation produced 148 CREATE operations; the single-module profile was not changed.

## Milestone 6.34 Validation

Run context: main workspace, composite unique groups (ADR-054) QA closure; date: 2026-08-06.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 44 test files and 163 tests.
- `npm run test:coverage` - passed; Statements 91.64%, Branches 76.13%, Functions 97.57%, Lines 92.6%.
- Full-profile wallet-service dry-run produced 148 CREATE operations, unchanged from the 6.33 baseline because `examples/wallet-service` declares no `uniqueGroups`. `npm run smoke:java-multimodule` (golden byte-comparison) passed, confirming non-regression.
- Real Maven build of a freshly generated `examples/composite-unique-service/model.yaml` project (`uniqueGroups: [[balance, externalId]]`), generated to a scratch output directory and validated with `mvn -B test`: Reactor `BUILD SUCCESS`, 117 tests run, 0 failures, 0 errors, 0 skipped. This is new-capability evidence, not golden-covered, demonstrating the generated `@UniqueConstraint(name = "uk_product_g2_balance_external_id_active_scope", columnNames = { "balance", "external_id", "deletion_scope" })` and the `ProductGatewayProvider.hasActiveUniqueConflict` active-row conflict predicate work end-to-end. `ProductHttpCreateTests.shouldReuseUniqueValueAfterSoftDelete` proves the group predicate is scoped to active rows, and `ProductRestorePersistenceTests.shouldKeepTheTombstoneWhenRestoreConflictsWithAnActiveUniqueValue` proves the group conflict predicate fires against a live database.
- Fixed a constraint-name collision defect found during independent QA review: `toJavaDatabaseUniqueConstraintName` previously joined column names with `_` regardless of arity, so a single-column attribute-level name (for example `tenant_code` from a `unique: true` attribute named `tenantCode`) could collide byte-for-byte with a composite group name (for example `uniqueGroups: [["tenant", "code"]]`), silently merging two distinct JPA `@UniqueConstraint`s into one weaker constraint. Multi-column group names now carry a `gN_` arity-disambiguating segment (for example `uk_product_g2_tenant_code_active_scope`) while single-column names remain byte-identical to prior output. Verified against real Hibernate-emitted DDL: before the fix the two constraints merged into `unique (tenant_code, deletion_scope, tenant, code)`; after the fix they render as two separate constraints, `unique (tenant_code, deletion_scope)` and `unique (tenant, code, deletion_scope)`.
- Removed 152 unreferenced golden files under `tests/golden/java-spring-clean-multimodule/` that were accidentally committed alongside the real 148 (verified by diffing the full set of expected golden paths, derived from the actual generation plan, against every tracked file in that directory: 148 matched exactly with zero missing, and 152 were dead files under an unreachable path shape that no test ever reads).

## Milestone 6.35 Validation

Run context: main workspace, auditing (createdAt/updatedAt) capability; date: 2026-08-07.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 45 test files and 194 tests.
- `npm run test:coverage` - passed; Statements 92%, Branches 80.09%, Functions 97.5%, Lines 92.95%.
- Full-profile wallet-service dry-run produced 148 CREATE operations, unchanged from the 6.34 baseline because `examples/wallet-service` declares no `audited` entity. `npm run smoke:java-multimodule` (golden byte-comparison) passed, confirming non-regression.
- Real Maven build of a freshly generated `examples/audited-wallet-service/model.yaml` project (`Wallet` entity, `audited: true`), generated to a scratch output directory and validated with `mvn -B test`: Reactor `BUILD SUCCESS`, 199 tests run (54 core + 14 entrypoints-rest + 17 infra-database + 114 configuration), 0 failures, 0 errors, 0 skipped across all four test-bearing modules. This matches Task 12's own compiler-driven-loop total for the same entity shape, confirming no regression was introduced by the Task 13 documentation-only changes. This is new-capability evidence, not golden-covered, demonstrating the generated `GetLocalDateTime`/`GetLocalDateTimeImpl` clock port, `CreateWalletUseCaseInteractor` setting both timestamps, `UpdateWalletUseCaseInteractor`/`PatchWalletUseCaseInteractor` setting only `updatedAt`, and `WalletGatewayProvider.update()` preserving `createdAt` via `entity.setCreatedAt(existing.getCreatedAt())` work end-to-end.

## Milestone 6.36 Validation

Run context: main workspace, default runtime datasource (in-memory H2) defect fix; date: 2026-08-07.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 45 test files and 197 tests.
- `npm run test:coverage` - passed; Statements 92.05%, Branches 80.14%, Functions 97.73%, Lines 93%.
- `npm run smoke:java-multimodule` (golden byte comparison) - passed, covering the regenerated `pom.xml` (H2 `runtime` scope), `application.yaml`, and `application-prod.yaml` goldens.
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:spring-context:java-multimodule` - passed.
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:maven-reactor:java-multimodule` - passed. A manual, unfiltered `mvn -B test` run against a freshly generated `examples/wallet-service/model.yaml` project confirmed Reactor `BUILD SUCCESS`, 201 tests run (54 core + 14 entrypoints-rest + 17 infra-database + 116 configuration), 0 failures, 0 errors, 0 skipped, with the two `@SpringBootTest` contexts (`MOCK` and `RANDOM_PORT`) sharing the same base in-memory H2 datasource with no cross-context interference.
- Full-profile wallet-service dry-run produced 148 CREATE operations, unchanged.
- Manual boot evidence against a freshly packaged `configuration` fat jar (`mvn -B -DskipTests package`): `jar tf` confirmed `BOOT-INF/lib/h2-2.4.240.jar` present; running the jar with no active Spring profile started successfully (`Started WalletServiceApplication in 3.591 seconds`) against `jdbc:h2:mem:wallet-service`; `GET /wallets` returned 200 with an empty page, `POST /wallets` returned 201, and `GET /wallets/{id}` returned 200 for the created record; running the same jar with `SPRING_PROFILES_ACTIVE=prod` and no `SPRING_DATASOURCE_URL` failed context startup with `IllegalArgumentException: 'url' must start with "jdbc"` (the unresolved `${SPRING_DATASOURCE_URL}` placeholder), confirming production has no H2 fallback.

## Milestone 6.45 Validation

Run context: main workspace, Docker capability; date: 2026-08-10.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 48 test files and 212 tests.
- `npm run smoke:java-multimodule` (golden byte comparison) - passed over all 160 artifacts, including the new `Dockerfile`, `.dockerignore` and `docker-compose.yml` and the regenerated `README.md`, `configuration/pom.xml` and `application.yaml`.
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:maven-reactor:java-multimodule` - passed.
- `mvn -B test` against a freshly generated `examples/wallet-service` project - Reactor `BUILD SUCCESS` across all five modules; `configuration` ran 117 tests with 0 failures, 0 errors, 0 skipped, including the new `ActuatorHealthSmokeTests.healthEndpointReportsUp`, which proves `/actuator/health` returns 200 with `status: UP` and no `components` field. That endpoint is the target of the generated container `HEALTHCHECK`.
- Full-profile dry-run produced 160 CREATE operations, up from 156; the `build` module rose from 8 to 11.
- Both generated base image tags (`maven:3.9-eclipse-temurin-25-alpine`, `eclipse-temurin:25-jre-alpine`) were confirmed published for `linux/amd64` and `linux/arm64`.
- No `docker build` or `docker compose up` was executed: no Docker daemon is available in this environment, so container behavior itself is unverified. See [ADR-066](../adr/ADR-066-generated-docker-capability.md).
- The single-module `java-spring-clean` and `nestjs-clean-architecture` profiles were not changed by this milestone.

## Milestone 6.46 Validation

Run context: main workspace, generated i18n policy; date: 2026-08-10.

- `npm run typecheck` and `npm run build` - passed.
- Built CLI dry-run and generation produced 164 CREATE operations, including `LocaleConfiguration.java`, `LocaleNegotiationTests.java`, and the three split architecture test classes.
- `mvn -B test '-Dspring.profiles.active=test'` against the freshly generated wallet project - Reactor `BUILD SUCCESS`; configuration ran 119 tests with 0 failures, 0 errors, 0 skipped, including both locale-negotiation tests.
- The two new golden files were copied from that fresh CLI output and their SHA-256 hashes matched the generated files.
- Focused Vitest producer/integration/smoke run - 4 test files and 27 tests passed; `npm test` - 48 test files and 212 tests passed; `npm run smoke:java-multimodule` - 1 test passed with golden byte comparisons.

## Milestone 6.47 Validation

Run context: main workspace, split generated ArchUnit suite; date: 2026-08-10.

- `npm run typecheck`, `npm run build`, and `npm test` passed.
- Fresh built-CLI dry-run and generation produced 164 CREATE operations and emitted `LayerDependencyArchitectureTests.java`, `FrameworkIsolationArchitectureTests.java`, and `PackageStructureArchitectureTests.java`.
- The three replacement goldens were copied from that fresh CLI output and their SHA-256 hashes matched the generated files.
- `npm run smoke:java-multimodule` passed its golden byte comparison.
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:archunit:java-multimodule` passed and confirmed all three architecture Surefire reports.
- `mvn -B clean verify` against the freshly generated wallet project passed with Reactor `BUILD SUCCESS`.

## Milestone 6.48 Validation

Run context: main workspace, generated mutation testing capability; date: 2026-08-10.

- `npm run typecheck`, `npm run build`, and `npm test` passed.
- The full-profile count stayed at 164 CREATE operations: the PIT configuration is a Maven profile inside the existing `core/pom.xml`, not a new artifact.
- `mvn -B clean verify` against a freshly generated wallet project passed with Reactor `BUILD SUCCESS` and did not run PIT, confirming the `mutation` profile is inert by default.
- `mvn -B -P mutation -pl core verify` against the same project passed: 26 mutations generated, 24 killed (92%), 1 survived, 1 with no coverage, test strength 96%, line coverage of mutated classes 82/86 (95%), in roughly 19 seconds.
- `core/target/pit-reports/` contained `index.html`, `mutations.xml` and per-package output, with no timestamped subdirectory.
- PIT 1.19.1 - the version Maven Central's search API reports as latest - fails against this Golden Path with `Unsupported class file major version 69` because the generated project targets Java 25. The pinned 1.25.9 comes from `maven-metadata.xml`.
- The four changed goldens (`pom.xml`, `core/pom.xml`, `README.md`, `.github/workflows/java-ci.yml`) were copied from that fresh CLI output.

## Milestone 6.49 Validation

Run context: main workspace, generated Testcontainers verification; date: 2026-08-10.

- `npm run typecheck`, `npm run build`, and `npm test` passed (48 files, 212 tests).
- Fresh built-CLI dry-run produced 165 CREATE operations, up from 164, adding `WalletGatewayProviderIT.java`.
- `mvn -B clean verify` against a freshly generated wallet project passed with Reactor `BUILD SUCCESS` and 119 tests; the `*IT` compiled but did not run and no `failsafe-reports/` directory was produced, confirming Surefire ignores it.
- `mvn -B -P integration-test -pl infra/database -am verify` selected and executed `WalletGatewayProviderIT` through Failsafe.
- The container assertions did **not** execute on this machine: Testcontainers reported `Could not find a valid Docker environment`. Docker here runs inside WSL (`D:\Bin\docker.cmd` is `wsl docker`), exposing no Windows named pipe and no TCP endpoint, and WSL has no JDK. Neither the daemon nor WSL was reconfigured. The container path is covered by the new CI step and should be treated as unproven until that step runs green.
- Boot 4.1.0 manages Testcontainers 2.0.5 and PostgreSQL 42.7.11, so no version is restated in the generated POMs. Testcontainers 2.x renames the artifacts to `testcontainers-postgresql` / `testcontainers-junit-jupiter`, moves `PostgreSQLContainer` to `org.testcontainers.postgresql`, and drops its self-type generic.

## Milestone 6.50 Validation

Run context: main workspace, generated developer scripts and smoke requests; date: 2026-08-10.

- `npm run typecheck`, `npm run build`, and `npm test` passed (48 files, 212 tests).
- Fresh built-CLI dry-run produced 168 CREATE operations, up from 165, adding `run.sh`, `run.cmd` and `Smoke.http`.
- The generated `run.sh` was executed under `sh`: `help` printed all five tasks and an unknown task printed usage to stderr and exited 1.
- The generated `run.cmd` was executed under `cmd.exe` with the same two cases and identical behavior.
- `Smoke.http` renders `{{baseUrl}}` correctly through the Nunjucks `raw` escaping and emits well-formed JSON bodies.

## Milestone 6.51 Validation

Run context: main workspace, generated coverage threshold gate; date: 2026-08-10.

- `npm run typecheck`, `npm run build`, and `npm test` passed (48 files, 212 tests).
- Per-module coverage measured from the generated `jacoco.csv` after 6.41, 6.42, 6.49 and 6.50: `core` 0.917 line / 0.968 branch, `entrypoints/rest` 0.891 / 0.780, `infra/database` 0.872 / 0.650, `configuration` 0.880 / 0.429. The two modules ADR-060 flagged moved from 0.442 and 0.303 line coverage to 0.891 and 0.872.
- `mvn -B clean verify` against a freshly generated wallet project reported "All coverage checks have been met." for all four modules with Reactor `BUILD SUCCESS`.
- Negative test: raising the generated minimum to 0.95 and re-running `mvn -B verify` failed with `Rule violated for bundle wallet-service-core: lines covered ratio is 0.91, but expected minimum is 0.95`, confirming the rule is enforced and not merely declared.
- No branch rule was set. `configuration` has 14 branches in total and all 8 misses are in `CorsProperties` (5/12) and the anonymous `WebMvcConfigurer` in `CorsWebConfiguration` (1/2), so any uniform branch minimum above 0.42 fails every generated project and any minimum at or below it is vacuous.

## Milestone 8.1 Validation

Measured on branch `feat/dotnet-8.1-skeleton` ([ADR-102](../adr/ADR-102-dotnet-solution-skeleton.md)).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 7 CREATE (`global.json`, `Directory.Build.props`, `Directory.Packages.props`, `wallet-service.slnx`, `.gitignore`, `src/main/Core/Core.csproj`, `src/main/Core/Domains/Wallets/Models/Wallet.cs`); `--module build` 5; `--module core` 2.
- Pinned values (adapter constants in `packages/adapter-dotnet/src/platform/DotNetPlatform.ts`): SDK `10.0.115`, `rollForward` `latestPatch`, `allowPrerelease` `false`, target framework `net10.0`, `LangVersion` `14` (from the profile), no NuGet packages (empty Central Package Management catalog). The reserved implicit-using list (404 type names) is derived from `Microsoft.NETCore.App.Ref` 10.0.x by `scripts/dotnet/list-implicit-using-type-names.cs`. CI installs the SDK with `actions/setup-dotnet` `v6.1.0` (`0f4a354dd5547a28c70b7853dbd95d5b67886e73`) from the golden `global.json`.
- Environment variable: `CODEGEN_REQUIRE_DOTNET_SMOKE=true` turns an absent or unsatisfiable SDK into a failure; unset, the build smoke skips with a warning (demonstrated with `dotnet` removed from `PATH`).
- `npm test`: 84 Vitest files and 651 tests passing. `npm run test:coverage`: Statements 97.81%, Branches 91.5%, Functions 99.84%, Lines 98.5%.
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 98.16% (322 killed, 51 timed out, 6 survived, 1 without coverage), exit 0 against the break threshold of 85.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet`: 3 tests passed; the smoke logged SDK `10.0.115`. `[build]` and `[build, core]` both built with exit 0 and no CS diagnostics; `dotnet sln list` equalled the generated projects; the nullable probe failed with `CS8618`; the derived implicit-using list equalled the adapter's.
- `npm run smoke:dotnet` (8 tests), `smoke`, `smoke:java-multimodule`, `smoke:nestjs`, `smoke:boundaries:nestjs`, and, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, `smoke:maven` and `smoke:maven:java-multimodule` passed. Java and NestJS packs, goldens, `packages/core` and `examples/` are unchanged.
- `unique`, `uniqueGroups` and `audited` are accepted and not rendered by the .NET skeleton.
- First remote CI run (2026-12-15, run 49537227207, merge commit `e39d61e`): `actions/setup-dotnet` read the golden `global.json` (`10.0.115`, `latestPatch`) and installed SDK `10.0.116`, the newest `1xx` patch, confirming the roll-forward behaviour at runtime. `Smoke .NET golden` (8 tests) and `.NET solution build smoke` (3 tests, `CODEGEN_REQUIRE_DOTNET_SMOKE=true`) passed on it; the Java Multimodule Maven Smoke workflow also passed.

## Milestone 8.2 Validation

Measured on branch `feat/dotnet-8.2-core-use-cases` ([ADR-103](../adr/ADR-103-dotnet-core-use-cases-and-unit-tests.md)).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 25 CREATE; `--module build` 6 (`global.json`, `Directory.Build.props`, `Directory.Packages.props`, `nuget.config`, `wallet-service.slnx`, `.gitignore`); `--module core` 19 (`Core.csproj`, 4 files under `Commons/Exceptions`, 11 files under `Domains/Wallets`, `UnitTest.Core.csproj` and 2 test classes). The 25 golden files equal the CLI output byte for byte; 18 are new and 3 changed (`global.json`, `Directory.Packages.props`, `wallet-service.slnx`).
- Pinned values (adapter constants in `packages/adapter-dotnet/src/platform/DotNetPlatform.ts`): SDK `10.0.115` (`latestPatch`), target framework `net10.0`, `xunit.v3` `4.0.4` as the whole Central Package Management catalog, test runner `Microsoft.Testing.Platform` (the `test` section of the generated `global.json`), NuGet source `nuget.org` (`https://api.nuget.org/v3/index.json`) in a generated `nuget.config` that clears every other source. Transitive packages restored for `UnitTest.Core`: `xunit.v3.mtp-v2`, `xunit.v3.core.mtp-v2`, `xunit.v3.assert`, `xunit.v3.common`, `xunit.v3.extensibility.core`, `xunit.v3.runner.common`, `xunit.v3.runner.inproc.console` (`4.0.4`), `xunit.analyzers` `2.4.0`, `Microsoft.Testing.Platform`, `.MSBuild`, `Extensions.Telemetry` and `Extensions.TrxReport.Abstractions` (`2.5.3`), `Microsoft.ApplicationInsights` `2.23.0`, `Microsoft.Bcl.AsyncInterfaces` `6.0.0`, `Microsoft.Win32.Registry` `5.0.0`, `System.Security.AccessControl` `6.0.1`; no advisories. The reserved Xunit list (51 type names) is derived from the restored packages by `scripts/dotnet/list-test-framework-type-names.cs`.
- Coded errors `DOTNET015` to `DOTNET018` added (`DOTNET001` to `DOTNET014` unchanged).
- `npm test`: 90 Vitest files and 780 tests passing. `npm run test:coverage`: Statements 97.91%, Branches 91.88%, Functions 99.85%, Lines 98.55% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 97.87% (634 killed, 9 timed out, 14 survived, 0 without coverage), exit 0 against the break threshold of 85. The survivors are equivalent tie-break and guard mutants in `DotNetSolutionTransformer.ts` (7), the `DotNetModelValidator.ts` feature-collision guard and `declaringRecords` early return (5), and the two generated-list parsers (2).
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet`: 5 tests passed on SDK `10.0.115`. `[build]` and `[build, core]` restored, built and (with `core`) ran `dotnet test`: wallet total 6, failed 0, succeeded 6; a primitives model (three entities covering every primitive type, required and optional) built and ran 23 of 23 tests; no coded diagnostic other than `NU1900`; the nullable probe failed with `CS8618`; the implicit-using list (404) and the Xunit list (51) equalled the derived ones; the only type the build generates into the `<Root>.UnitTest.Core` namespace is `SelfRegisteredExtensions`.
- Feed unreachable: a restore against a refused `https://127.0.0.1:9` source failed with `NU1301` only and was classified as an unavailable feed (skip with a warning unset, failure with the flag); an `http` source failed with `NU1302`, which is not classified as an unavailable feed.
- `npm run smoke:dotnet` (8 tests), `smoke`, `smoke:java-multimodule`, `smoke:nestjs`, `smoke:boundaries:nestjs`, and, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, `smoke:maven` and `smoke:maven:java-multimodule` passed. Java and NestJS packs, goldens, `packages/core`, the CLI sources and `examples/` are unchanged.
- CI dependency: the `.NET solution build smoke` step now restores `xunit.v3` from nuget.org, so the CI job depends on nuget.org reachability; with `CODEGEN_REQUIRE_DOTNET_SMOKE=true` an `NU1301` restore failure fails the job (an advisory `NU1901`-`NU1904` does as well).
- `unique`, `uniqueGroups` and `audited` are accepted and not rendered by the .NET use-case layer; update, delete, paging, filter and sort are not generated.

## Milestone 8.3 Validation

Measured on branch `feat/dotnet-8.3-infra-persistence` ([ADR-104](../adr/ADR-104-dotnet-in-memory-infra-persistence.md)).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 34 CREATE; `--module build` 6; `--module core` 19; `--module infra-persistence` 28 (the 19 `core` files and 9 of its own: `Infra.Persistence.csproj`, 5 files under `Domains/Wallets`, `IntegrationTest.Infra.Persistence.csproj` and 2 test classes); `--module build --module infra-persistence` 34. The 34 golden files equal the CLI output byte for byte; 9 are new and 1 changed (`wallet-service.slnx`).
- Coded errors: `DOTNET019` added, `DOTNET018` extended to the persistence entity record (`DOTNET001` to `DOTNET017` unchanged).
- `npm test`: 92 Vitest files and 803 tests passing (baseline 90 and 780). `npm run test:coverage`: Statements 97.93%, Branches 91.9%, Functions 99.85%, Lines 98.56% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 98.44% (739 killed, 17 timed out, 12 survived, 0 without coverage; 768 mutants), exit 0 against the break threshold of 85. The 12 survivors are equivalent or unreachable-by-design mutants that predate this milestone: the tie-break and equality mutants of the ordinal comparator in `DotNetSolutionTransformer.ts` (5: `<` to `<=` and `>` to `>=` / `<=`, and the `> ? 1 : 0` conditions, whose equal-name case never occurs because project paths are deduplicated first), the `slice(0, -2)` to `slice(0, +2)` mutant (equivalent for the four-segment project paths every module declares) and the optional-chaining guard on the folder lookup in the same file (2, the folder always exists), the `other.typeName !== undefined` and `other.index !== index` guard conditions of the feature-collision check in `DotNetModelValidator.ts` (4, an entity compared with itself or with an invalid name cannot produce a feature-name match), and the `declaringRecords` early return for an undefined type name (1, its only caller already skips that case). An independent QA rerun scored 98.31% (737 killed, 18 timed out, 13 survived): the extra survivor is the equivalent `name !== undefined` guard of the generated-list parser in `ImplicitUsingTypeNames.ts`, an unchanged file, so the survivor count varies by one between runs. None is in code added by this milestone: `GeneratedTypeNames.ts`, `PersistenceMessageRules.ts`, the new producer and the transformer are at 100%.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet`: 5 tests passed on SDK `10.0.115`. The selections were exactly `[build]`, `[build, core]` and `[build, core, infra-persistence]`; the wallet totals were 6 (with `core`) and 12 (with `infra-persistence`), 0 failed; the primitives model (three entities, every primitive type) ran 41 of 41 tests; no coded diagnostic other than `NU1900`; `SelfRegisteredExtensions` was the only generated type in the `UnitTest.Core` and `IntegrationTest.Infra.Persistence` root namespaces; the nullable probe failed with `CS8618`; the implicit-using and Xunit lists equalled the derived ones.
- `npm run smoke:dotnet`: 10 tests passed (8 before). `smoke`, `smoke:java-multimodule`, `smoke:nestjs`, `smoke:boundaries:nestjs`, and, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, `smoke:maven` and `smoke:maven:java-multimodule` passed. Java and NestJS packs, goldens, `packages/core`, `examples/` and the CI workflows are unchanged.
- `audited-wallet-service` and `composite-unique-service` generate with exit 0 and no `unique`, `uniqueGroups` or `audited` artifact.
- No DI registration is generated; a duplicate identifier surfaces as an `InvalidOperationException` until a later milestone maps it.

## Milestone 8.4 Validation

Measured on branch `feat/dotnet-8.4-web-api` ([ADR-105](../adr/ADR-105-dotnet-web-api-entrypoint-and-error-contract.md)).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 50 CREATE; `--module build` 6; `--module core` 19; `--module infra-persistence` 28; `--module web-api` 35 (the 19 `core` files and 16 of its own: `EntryPoint.WebApi.csproj`, 2 files under `Commons/Models`, 1 under `Commons/Exceptions`, 2 under `Commons/Presenters`, 4 under `Domains/Wallets`, `IntegrationTest.EntryPoint.WebApi.csproj`, `WebApiTestHost`, 2 shared test classes and 2 endpoint test classes); `--module build --module infra-persistence` 34; `--module build --module web-api` 41. The 50 golden files equal the CLI output byte for byte; 16 are new and 2 changed (`Directory.Packages.props`, `wallet-service.slnx`). The .NET template pack has 50 templates (34 before; 16 added).
- Pinned values (adapter constants in `packages/adapter-dotnet/src/platform/DotNetPlatform.ts`): SDK `10.0.115`, `xunit.v3` `4.0.4` and `Microsoft.AspNetCore.TestHost` `10.0.16` (listed first) as the Central Package Management catalog. `EntryPoint.WebApi.csproj` has one `FrameworkReference` (`Microsoft.AspNetCore.App`) and one `ProjectReference` (Core) and no package. The framework type list (`WebApiTypeNames.ts`: 594 declarations of 593 names in 12 namespaces) is derived from the `Microsoft.AspNetCore.App.Ref` and `Microsoft.NETCore.App.Ref` packs and the restored TestHost package by `scripts/dotnet/list-web-api-type-names.cs`.
- Coded errors: `DOTNET020` added; `DOTNET015`, `DOTNET017`, `DOTNET018` and `DOTNET019` extended (`DOTNET001` to `DOTNET014` and `DOTNET016` unchanged). The generated names per entity grow from 15 to 19.
- `npm test`: 96 Vitest files and 881 tests passing (baseline 92 and 803). `npm run test:coverage`: Statements 98%, Branches 92.2%, Functions 99.86%, Lines 98.61% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 98.62% (1053 killed, 22 timed out, 15 survived, 0 without coverage; 1090 mutants), exit 0 against the break threshold of 85; an earlier run of the same code scored 98.81% (1054 killed, 27 timed out, 13 survived), and an independent QA rerun scored 98.72% (14 survived, the `Routing` namespace survivor killed), so the survivor count varies between runs. Survivors, all equivalent: the tie-break, equality and `slice(0, -2)` mutants of the ordinal comparator and folder logic in `DotNetSolutionTransformer.ts` (5, unchanged from 8.3); the `other.typeName !== undefined` and `other.index !== index` guards of the feature-collision check and the `declaringRecords` early return in `DotNetModelValidator.ts` (5, unchanged from 8.3); the `name !== undefined` guard of the three generated-list parsers (3: `ImplicitUsingTypeNames.ts`, `TestFrameworkTypeNames.ts` and the new `WebApiTypeNames.ts`, each of which is also a guard that a split line cannot trigger); and the two namespaces `Microsoft.AspNetCore.Http.HttpResults` and `Microsoft.AspNetCore.Routing` of the `DOTNET020` endpoints group in `DotNetModelValidator.ts` (2), which no generated name can collide with in the current 594-type list (the group lists the namespaces the endpoints import, so a future list that adds a colliding type needs them). The new producer, `RestNames.ts`, `JsonSampleValueResolver.ts`, `WebMessageRules.ts`, `ReservedNames.ts` and the transformer are at 100%; `JsonSampleValueResolver.ts` scored 96.49% on the first run until its `int32` and `int64` cases were merged (the separate cases were equivalent mutants) and 100% after.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet`: 5 tests passed on SDK `10.0.115` (resolved by the generated `global.json`). The selections were exactly `[build]`, `[build, core]`, `[build, core, infra-persistence]`, `[build, core, web-api]` and `[build, core, infra-persistence, web-api]`; the wallet totals were 0, 6, 12, 17 and 23, 0 failed (`web-api` adds 11: the exception handler 1, the converter 3, create 4, get-by-id 3); the primitives model (three entities, every primitive type, all four modules) ran 65 of 65 tests; no coded diagnostic other than `NU1900`; `SelfRegisteredExtensions` was the only generated type in the `UnitTest.Core`, `IntegrationTest.Infra.Persistence` and `IntegrationTest.EntryPoint.WebApi` root namespaces; the nullable probe failed with `CS8618`; the implicit-using (404), Xunit (51) and web API (594) lists equalled the derived ones.
- `npm run smoke:dotnet`: 12 tests passed (10 before). `smoke`, `smoke:java-multimodule`, `smoke:nestjs`, `smoke:boundaries:nestjs`, and, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, `smoke:maven` and `smoke:maven:java-multimodule` passed. Java and NestJS packs, goldens, `packages/core`, `examples/`, the `build`, `core` and `infra-persistence` templates and the CI workflows are unchanged.
- `audited-wallet-service` and `composite-unique-service` generate with exit 0 and no `unique`, `uniqueGroups` or `audited` artifact; every `examples/*/model.yaml` generates with exit 0.
- No host, registration code, OpenAPI package or document is generated; a duplicate identifier is a 500; an unsupported media type, a disallowed method and an unknown route answer with an empty body. CI dependency: the `.NET solution build smoke` step also restores `Microsoft.AspNetCore.TestHost` from nuget.org.

## Milestone 8.5 Validation

Measured on branch `feat/dotnet-8.5-bootstrap` ([ADR-106](../adr/ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md)). This milestone completes the Phase 8 foundation; Release 3 is not complete (milestones 8.6 to 8.20 are Planned).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 59 CREATE; `--module build` 6; `--module core` 19; `--module infra-persistence` 28; `--module web-api` 36 (the 19 `core` files and 17 of its own: the 16 of 8.4 plus `WebApiRegistrations.cs`); `--module bootstrap` 53 (the 19 `core`, 9 `infra-persistence` and 17 `web-api` files and 8 of its own: `Bootstrap.csproj`, `Program.cs`, `appsettings.json`, `CoreRegistrations.cs`, `InfraPersistenceRegistrations.cs`, `IntegrationTest.Bootstrap.csproj`, `CompositionRootTests.cs` and `OpenApiDocumentTests.cs`); `--module build --module infra-persistence` 34; `--module build --module web-api` 42; `--module build --module bootstrap` 59. The 59 golden files equal the CLI output byte for byte; 9 are new and 3 changed (`Directory.Packages.props`, `wallet-service.slnx`, `WebApiTestHost.cs`). The .NET template pack has 59 templates (50 before; 9 added) and `npm run build` precompiles 366 templates in 4 packs.
- Pinned values (adapter constants in `packages/adapter-dotnet/src/platform/DotNetPlatform.ts`): SDK `10.0.115`; Central Package Management catalog, ordinally, `Microsoft.AspNetCore.Mvc.Testing` `10.0.16`, `Microsoft.AspNetCore.OpenApi` `10.0.16`, `Microsoft.AspNetCore.TestHost` `10.0.16` and `xunit.v3` `4.0.4`. `Bootstrap.csproj` uses the Web SDK with one package (`Microsoft.AspNetCore.OpenApi`) and three project references (Core, EntryPoint.WebApi, Infra.Persistence); it is the only main project that references Infra.Persistence. The nine Web SDK implicit usings are the constant `DOTNET_WEB_SDK_IMPLICIT_USINGS`. The framework type list (`WebApiTypeNames.ts`: 671 declarations of 666 names in 16 namespaces, 77 declarations more than in 8.4 and none fewer) is derived by `scripts/dotnet/list-web-api-type-names.cs` from the reference packs and the restored `IntegrationTest.Bootstrap` project. Regeneration (ADR-106 D11): generate the wallet profile into an empty directory with the built CLI, `dotnet restore <dir>/wallet-service.slnx`, then `dotnet run scripts/dotnet/list-web-api-type-names.cs -- <dir>/src/test/IntegrationTest.Bootstrap/obj/project.assets.json <listing.txt>` and replace the body of `WEB_API_LINES` with the listing.
- Coded errors: no new code. `DOTNET017` is extended (29 referenced framework types; a root or feature segment `Program`, `JsonDocument` or `IApplicationBuilder` is rejected) and `DOTNET020` gains the groups "bootstrap registrations" and "bootstrap tests", which reject nothing today. Entities `Program`, `CoreRegistrations`, `WebApiRegistrations`, `Host`, `Route` and `Endpoint`, and roots `io.coreRegistrations` and `io.webApiRegistrations`, are accepted.
- `npm test`: 98 Vitest files and 934 tests passing (baseline 96 and 881). `npm run test:coverage`: Statements 98.02%, Branches 92.24%, Functions 99.86%, Lines 98.63% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.19% (1179 killed, 50 timed out, 10 survived, 0 without coverage; 1239 mutants), exit 0 against the break threshold of 85; two earlier runs scored 99.44% (1201 killed, 41 timed out, 7 survived) and 99.19% (1192 killed, 37 timed out, 10 survived), so the survivor count varies between runs. Every survivor is an equivalent mutant of code that predates this milestone (the ordinal comparator, `slice(0, -2)` and `get(...)?.add` of `DotNetSolutionTransformer.ts`, the `other.typeName !== undefined` and `declaringRecords` guards of `DotNetModelValidator.ts` and the `name !== undefined` guards of the generated-list parsers); the new producer, `Usings.ts`, `RegistrationRules.ts`, `RestNames.ts`, the transformer and both new `DOTNET020` groups are at 100%, so no equivalent mutant was added by this milestone. One intermediate run reported three extra survivors in the namespace list of the `DOTNET020` endpoints group (`Builder`, `HttpResults`, `Routing`); a scoped rerun of `DotNetModelValidator.ts` and the later full run did not reproduce them. An independent QA rerun scored 99.11% (1204 killed, 11 timed out, 24 survived, 0 without coverage): 22 survivors in the pre-existing `DotNetSolutionTransformer.ts` comparator and `DotNetModelValidator.ts` guards, and 2 in the namespace list of the pre-existing `DOTNET020` endpoints group (`Builder`, `Routing`), the same intermittent survivors as above, so the score stays at or above 99% while the survivor count varies between runs.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet`: 5 tests passed on SDK `10.0.115`, with no skip. The selections were exactly `[build]`, `[build, core]`, `[build, core, infra-persistence]`, `[build, core, web-api]`, `[build, core, infra-persistence, web-api]` and `[build, bootstrap, core, infra-persistence, web-api]`; the wallet totals were 0, 6, 12, 17, 23 and 26, 0 failed (`bootstrap` adds 3: the singleton registrations 1, the round trip 1 and the OpenAPI document 1); the primitives model (three entities, every primitive type, all five modules) ran 72 of 72 tests; no coded diagnostic other than `NU1900`; `SelfRegisteredExtensions` was the only generated type in the root namespaces of the four test projects; the namespaces Bootstrap's `GlobalUsings.g.cs` adds to Core's equalled `DOTNET_WEB_SDK_IMPLICIT_USINGS`; the implicit-using (404), Xunit (51) and web API (671, 666 names, 16 namespaces) lists equalled the derived ones.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet`: 6 tests passed. The generated wallet service restored, built and passed 26 of 26 tests, then `dotnet <Root>.Bootstrap.dll` on a loopback ephemeral port in Production answered: `POST /wallets` 201 with `Location: /wallets/<id>` and `{"id":"<id>","balance":125.5}`, `GET` 200 with the same body; an unknown identifier 404 `{"code":404,"message":"Wallet was not found.","fields":[]}`; `/wallets/not-a-uuid` 400 with `id` `Invalid value.`, `POST {}` 400 with `id` `Identifier is required.` and `balance` `Balance is required.`, an identifier `rejected-value` and a balance `"12"` 400 `Invalid value.`, none echoing the value; a duplicate `POST` 500 `{"code":500,"message":"Internal server error.","fields":[]}`; `GET /openapi/v1.json` 200 with `openapi` `3.1.1`, paths `/wallets` and `/wallets/{id}` and operations `CreateWallet` and `GetWalletById`. No `dotnet` process survived and the temporary directory was removed. With `dotnet` hidden from `PATH` and the flag unset the gate skips (6 skipped); with the flag `true` it fails with ".NET generated project smoke requires the .NET SDK and NuGet feed access (CODEGEN_REQUIRE_DOTNET_SMOKE=true), but the 'dotnet' executable was not found on PATH." The skip text, with the subject ".NET generated project smoke", is covered by a unit test of `unavailableMessage`.
- `npm run smoke:dotnet`: 14 tests passed (12 before). `smoke` (1), `smoke:java-multimodule` (1), `smoke:nestjs` (3), `smoke:boundaries:nestjs` (13) and, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`, `smoke:maven` (1) and `smoke:maven:java-multimodule` (1) passed with unchanged counts. Java and NestJS packs, goldens, `packages/core`, `examples/`, `NpmSmokeSupport.ts`, `MavenSmokeSupport.ts` and the other workflows are unchanged; `GenerateCommand.ts` gained two lines.
- CI: the `validate` job gains the step `.NET generated project smoke` (`npm run smoke:generated-project:dotnet` with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`) after `.NET solution build smoke` and before SonarCloud. It restores `Microsoft.AspNetCore.Mvc.Testing` and `Microsoft.AspNetCore.OpenApi` from nuget.org too.
- Known limits: the OpenAPI document and `AllowedHosts` `*` are served in every environment until milestone 8.14; `Microsoft.AspNetCore.Mvc.Testing` pulls `Microsoft.Extensions.*` 10.0.16 into the test project; the packages are 10.0.16 and the local runtime 10.0.15 (CI installs SDK 10.0.116). `unique`, `uniqueGroups` and `audited` stay unrendered.

## Milestone 8.6 Validation

Measured on branch `feat/dotnet-8.6-readiness-audit`. Documentation-only milestone with no ADR: it adds the [.NET Parity Gap Plan](DOTNET-PARITY-GAP-PLAN.md), refines roadmap rows 8.7 to 8.20 and changes no generator code, profile, template pack, golden, example, script or workflow. Generated output is unchanged. Release 3 is not complete.

- `npm run lint` exit 0; `npm run build` exit 0; `npm test`: 98 Vitest files and 934 tests passing, unchanged from milestone 8.5. The first `npm test` run failed all files with the known Vitest start-up flake and passed after a pause and a rerun, with no change in between.
- Known limits, each with its owning milestone and the evidence in the plan: a duplicate identifier `POST` answers 500 and the 8.5 generated-project smoke pins it (finding F1, milestone 8.12, which maps a `ConflictException` to 409); the OpenAPI document and `AllowedHosts` `*` are served in every environment (K1, milestone 8.14). Package, runtime and SDK patch skew (K2) is a maintenance watch item with no owner.
- Persistence technology (EF Core or Dapper), schema management and the persistence test strategy stay open and are decided by the milestone 8.17 ADR.

## Milestone 8.7 Validation

Measured on branch `feat/dotnet-8.7-pagination-filtering` ([ADR-107](../adr/ADR-107-dotnet-pagination-and-filtering.md)). Closes parity gap X1; Release 3 is not complete (milestones 8.8 to 8.20 are Planned).

- Dry-run, `examples/wallet-service/model.yaml`: full profile 81 CREATE (59 before); `--module build` 6; `--module core` 32 (19 before, 13 added: 5 shared sources, 2 shared tests, 5 entity sources and 1 entity test); `--module infra-persistence` 45 (28 before; its own files go from 9 to 13); `--module web-api` 54 (36 before; its own files go from 17 to 22); `--module bootstrap` 75 (53 before; its own 8 files are unchanged in number); `--module build --module infra-persistence` 51; `--module build --module web-api` 60; `--module build --module bootstrap` 81.
- Templates: 22 added (81 in the `dotnet-clean-architecture` pack); `npm run build` precompiles 388 templates in 4 packs (366 before). Goldens: 22 added and 9 changed (`WalletRepository`, `WalletPresenter`, `WalletEndpoints`, `CreateWalletEndpointTests`, `GetWalletByIdEndpointTests`, `CompositionRootTests`, `OpenApiDocumentTests`, `CoreRegistrations`, `InfraPersistenceRegistrations`), 50 unchanged; all regenerated from the built CLI. Java and NestJS packs and goldens are unchanged.
- Contract: `GET /<entities>?page=&size=&filter=` answers `{items,page,size,totalItems,totalPages}`; pages are zero-based, default size 20, maximum 100; `filter` is repeatable, `field:op[:value]`, AND-ed, with 12 operators allowed by attribute type; typed values are parsed in `EntryPoint.WebApi` only; invalid input answers 400 `Invalid request.` with fields `page`, `size` or `filter[i]` and never echoes the rejected value. Insertion order is the stable page order of `memory` (a nested `Slot(long Sequence, Entity)` record in the repository); `efcore`, added later, orders by the identifier ([milestone 8.27](#milestone-827-validation)).
- Generated tests: wallet 67 (26 before: Core 18, Infra.Persistence 22, WebApi 23, Bootstrap 4); primitives model 178 (72 before). Native `dotnet build` of the generated wallet: 0 warnings, 0 errors.
- Coded errors: no new code. `DOTNET020` gains page-type groups (page use case, gateway, provider, response); the entity generated names go from 19 to 26 and nine shared Core, Infra and WebApi type names are reserved. No new framework namespace is used, so the three framework type-name lists are not regenerated.
- `npm run lint` and `npm run typecheck` exit 0. `npm test`: 100 Vitest files and 1014 tests passing (98 and 934 before). `npm run test:coverage`: Statements 98.08%, Branches 92.46%, Functions 99.87%, Lines 98.67% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.68% (1490 killed, 79 timed out, 5 survived, 0 without coverage; 1574 mutants), exit 0 against the break threshold of 85. All 5 survivors are equivalent mutants of code that predates this milestone (the ordinal comparator of `DotNetSolutionTransformer.ts`, three of them, and the `other.typeName !== undefined` and `typeName === undefined` guards of `DotNetModelValidator.ts`). An independent QA rerun scored 98.92% (1536 killed, 21 timed out, 17 survived, 0 without coverage; 1574 mutants): besides survivors in pre-existing code (`DotNetSolutionTransformer.ts`, `DotNetModelValidator.ts`, `WebApiTypeNames.ts`), it reported two equivalent mutants in the new `FilterRules.ts` (the `boolean` and `uuid` case labels, which only break to the presence operators the default branch also yields), so the score stays at about 99% while the survivor count varies between runs.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true`: `smoke:dotnet` 14 passed; `smoke:build:dotnet` 5 passed (wallet totals 0, 18, 40, 41, 63 and 67; primitives 178 of 178; framework-list staleness checks passed); `smoke:generated-project:dotnet` 9 passed (3 new: paging and envelope, filtering, invalid input; the OpenAPI test pins `GetWalletPage` and the three query parameters). `smoke` (1) and `smoke:nestjs` (3) passed with unchanged counts; Java and NestJS packs and goldens, `packages/core`, `GenerateCommand.ts`, `profile.yaml` and the workflows are unchanged. Maven was not run (no Java artifact changed).
- Known limits: `sort` is ignored (milestone 8.11); an unregistered page use case fails at the first request with 500 rather than at startup (ADR-107 U1), so the test hosts register it; a duplicate identifier `POST` still answers 500 (F1, milestone 8.12); the in-memory filter scans the whole collection; `unique`, `uniqueGroups` and `audited` stay unrendered.

## Milestone 8.8 Validation

Measured on branch `feat/dotnet-8.8-health-checks` ([ADR-108](../adr/ADR-108-dotnet-health-checks.md)). Closes parity gap X2; Release 3 is not complete (milestones 8.9 to 8.20 are Planned).

- Native probe on the generated wallet (SDK 10.0.400), before implementation: `dotnet build` 0 warnings, 0 errors with no package or project file change; `GET /health-check/live` and `/ready` answer `200`, `Content-Type: text/plain` (no charset), body `Healthy`, `Cache-Control: no-store, no-cache`; `GET /health-check` answers `404`; `POST /health-check/live` answers `200` (any method). `/openapi/v1.json` lists exactly `/wallets` and `/wallets/{id}` both with and without `.ExcludeFromDescription()`. `ExcludeFromDescription()` on the builder `MapHealthChecks` returns needs `using Microsoft.AspNetCore.Http;` (CS1061 with only `Microsoft.AspNetCore.Builder`).
- Dry-run, `examples/wallet-service/model.yaml`: full profile 82 CREATE (81 before); `--module build` 6; `--module core` 32; `--module infra-persistence` 45; `--module web-api` 55; `--module bootstrap` 76; `--module build --module infra-persistence` 51; `--module build --module web-api` 61; `--module build --module bootstrap` 82.
- Templates: 1 added (82 in the `dotnet-clean-architecture` pack); `npm run build` precompiles 389 templates in 4 packs (388 before). Goldens: 1 added (`HealthEndpointTests.cs`) and 1 changed (`WebApiRegistrations.cs`), 80 unchanged; regenerated from the built CLI; two generations are byte-identical. Java and NestJS packs and goldens are unchanged.
- Contract: `GET /health-check/live` and `/health-check/ready` through `MapHealthChecks` in `WebApiRegistrations`; framework default `200` `text/plain` `Healthy`; both process-level; excluded from the OpenAPI description; no check, tag or JSON body (milestone 8.17).
- Generated tests: wallet 69 (67 before: Core 18, Infra.Persistence 22, WebApi 25, Bootstrap 4); primitives model 180 (178 before).
- Coded errors: none new. No new framework namespace is used (`Microsoft.AspNetCore.Http` was already imported and listed), so the three framework type-name lists are not regenerated.
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 100 Vitest files and 1014 tests passing (unchanged: the generator tests changed assertions, not counts). `npm run test:coverage`: Statements 98.08%, Branches 92.46%, Functions 99.87%, Lines 98.67% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.37% (1495 killed, 75 timed out, 10 survived, 0 without coverage; 1580 mutants), exit 0 against the break threshold of 85. The survivors are in `WebApiTypeNames.ts` (1), `FilterRules.ts` (1), `DotNetSolutionTransformer.ts` (5) and `DotNetModelValidator.ts` (3), none in code this milestone touched. An independent QA rerun scored 99.68%, so the score stays above 99% while the survivor count varies between runs.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true`: `smoke:dotnet` 14 passed; `smoke:build:dotnet` 5 passed (wallet totals 0, 18, 40, 43, 65 and 69; primitives 180 of 180; framework-list staleness checks passed); `smoke:generated-project:dotnet` 10 passed (1 new: the probes). `smoke` (1) and `smoke:nestjs` (3) passed. `packages/core`, `GenerateCommand.ts`, `profile.yaml` and the workflows are unchanged. Maven was not run (no Java artifact changed).
- Known limits: both probes are process-level and always `200`; the `503` path is neither generated nor tested until a check exists (8.17); the body is plain text, not `{"status":"UP"}`; the probes are served in every environment (8.14).

## Milestone 8.9 Validation

Measured on branch `feat/dotnet-8.9-localization` ([ADR-109](../adr/ADR-109-dotnet-localization.md)). Closes parity gap X3 and decision XD4; Release 3 is not complete (milestones 8.10 to 8.20 are Planned).

- Native probe on the generated wallet (SDK 10.0.400), before the tests and goldens were written: `dotnet build -warnaserror` 0 warnings, 0 errors with the raw UTF-8 catalog (no BOM, LF) and the header properties `Request.Headers.AcceptLanguage` and `Response.Headers.ContentLanguage` compiling with the handler's existing usings; no package or project file change. Over HTTP against the started host: `Accept-Language: pt-BR` on `POST /wallets` with `{}` answers `400`, `Content-Language: pt-BR` and `Requisição inválida.` with the two field messages in Portuguese; `de;q=1.0, pt;q=0.1` and `pt-PT` answer `pt-BR`; `fr-FR`, `xx-SECRET`, `pt;q=high` and no header answer `en`; an unknown id answers `404`, `Recurso Wallet não encontrado.`; `size=101` answers `400` with `O tamanho da página deve ser menor ou igual a 100.`. The body carries the accented letters as raw UTF-8 (`ã` is bytes `303 243`), not `\u`-escaped; no `Vary` header is written.
- Dry-run, `examples/wallet-service/model.yaml`: full profile 86 CREATE (82 before); `--module build` 6; `--module core` 32; `--module infra-persistence` 45; `--module web-api` 59; `--module bootstrap` 80; `--module build --module infra-persistence` 51; `--module build --module web-api` 65; `--module build --module bootstrap` 86. `audited-wallet-service`, `composite-unique-service` and `nestjs-identifier-only` also plan 86.
- Templates: 4 added (86 in the `dotnet-clean-architecture` pack); `npm run build` precompiles 393 templates in 4 packs (389 before). Goldens: 4 added (`LocaleNegotiation.cs`, `MessageCatalog.cs`, `LocaleNegotiationTests.cs`, `MessageCatalogTests.cs`) and 5 changed (`WebApiExceptionHandler.cs`, `WebApiExceptionHandlerTests.cs` and the three wallet endpoint test files), 77 unchanged; regenerated from the built CLI; two generations are byte-identical. Core, Infra.Persistence and Bootstrap goldens, the `.csproj` files, `Program.cs`, `GenerateCommand.ts` and `profile.yaml` are unchanged.
- Contract: English default and `pt-BR`; the wallet catalog holds 17 keys per locale. Negotiation is a pure function of `Accept-Language`; `Content-Language` is `en` or `pt-BR` on every handled response (`400`, `404`, `500`); the `500` message gained the key `common.error.internal-server-error`.
- Generated tests: wallet 98 (69 before: Core 18, Infra.Persistence 22, WebApi 54, Bootstrap 4); primitives model 215 (180 before). Native totals per module selection and the primitives total are asserted exactly by `smoke:build:dotnet`.
- Coded errors: none new. No new framework namespace is used, so the three framework type-name lists are not regenerated and their staleness checks passed unmodified.
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 102 Vitest files and 1037 tests passing (new: `LocalizationRules.test.ts`, the catalog-completeness integration test, and added assertions in the transformer, producer, reserved-name and message-rule tests). `npm run test:coverage`: Statements 98.11%, Branches 92.44%, Functions 99.87%, Lines 98.68% (thresholds 97 / 90 / 99 / 98 unchanged).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.53% (1617 killed, 85 timed out, 8 survived, 0 without coverage; 1710 mutants), exit 0 against the break threshold of 85. Three survivors are in the new `LocalizationRules.ts`: the equal-keys branch of the ordinal comparator, an equivalent mutant because catalog keys are unique (the same pattern as `DotNetSolutionTransformer.ts`, four survivors, and `DotNetModelValidator.ts`, two, both pre-existing code this milestone did not touch). An independent QA rerun scored 99.65% (6 survived, the same three equivalent `LocalizationRules.ts` comparator mutants among them), so the survivor count varies between runs.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true`: `smoke:dotnet` 14 passed; `smoke:build:dotnet` 5 passed (wallet totals 0, 18, 40, 72, 94 and 98; primitives 215 of 215; framework-list staleness checks passed); `smoke:generated-project:dotnet` 13 passed (3 new: Portuguese, quality and regional negotiation with a localized `500`, and the English fallback). `smoke` (1) and `smoke:nestjs` (3) passed. `packages/core`, `GenerateCommand.ts`, `profile.yaml` and the workflows are unchanged. Maven was not run (no Java artifact changed).
- Known limits: log messages, persistence failure texts, success payloads and OpenAPI text stay English; only `en` and `pt-BR` exist and `pt-PT` collapses to `pt-BR`; entity-specific Portuguese texts are neutral (`O campo Balance é obrigatório.`); a new locale needs a rule entry, a regenerated catalog and new test expectations.

## Milestone 8.10 Validation

Measured on branch `feat/dotnet-8.10-crud` ([ADR-110](../adr/ADR-110-dotnet-crud.md)). Closes parity gap X4; Release 3 is not complete (milestones 8.11 to 8.20 are Planned).

- Native probes on the generated wallet (SDK 10.0.400, then re-run under the generated `global.json`, SDK 10.0.116 against the pin 10.0.115 with `latestPatch`): the C# 14 `field` keyword presence tracking works on all 8 primitive types, including the datetime property with its `[JsonConverter]` (`{}` leaves the flag false, `{"x":null}` sets it, a wrong type answers `400` with the field name, OpenAPI shows only the real property); `TypedResults.NoContent()` answers `204` with an empty body; an unregistered use case interface in any mapped endpoint makes the whole route table throw (every route `500`), which is why the endpoint tests share one per-entity gateway fake. `dotnet build -warnaserror` on the generated wallet: 0 warnings, 0 errors.
- Dry-run, `examples/wallet-service/model.yaml`: full profile 113 CREATE (86 before); `--module build` 6; `--module core` 49; `--module infra-persistence` 66; `--module web-api` 82; `--module bootstrap` 107; `--module build --module infra-persistence` 72; `--module build --module web-api` 88; `--module build --module bootstrap` 113 (the same selections held 32, 45, 59 and 80 before). `audited-wallet-service`, `composite-unique-service` and `nestjs-identifier-only` also plan 113. The Java and NestJS counts are unchanged.
- Templates: 27 added (113 in the `dotnet-clean-architecture` pack); `npm run build` precompiles 420 templates in 4 packs (393 before). Goldens, regenerated from the built CLI: 27 added, 11 changed (`WalletRepository.cs`, the presenter, the endpoints, the two registrations, the composition-root and OpenAPI tests, the three existing endpoint tests and `MessageCatalog.cs`), 75 unchanged; two generations are byte-identical. Generated type names per entity: 44 (26 before); the web API curated framework list grew from 29 to 31 (`NoContent`, `JsonIgnore`).
- Contract: `PUT` and `PATCH` answer `200` with the entity, `DELETE` answers `204` with no body, an unknown identifier answers `404` on all three; PATCH has the Java semantics (an empty patch answers `400` with the key `common.patch.field.required` on the field `command`). The wallet catalog holds 18 keys per locale (17 before).
- Generated tests: wallet 133 (98 before: Core 30, Infra.Persistence 30, WebApi 68, Bootstrap 5); primitives model 336 (215 before). Native totals per module selection (0, 30, 60, 98, 128 and 133) and the primitives total are asserted exactly by `smoke:build:dotnet`, from per-entity formulas.
- Coded errors: none new. No new framework namespace is used, so the three framework type-name lists are not regenerated and their staleness checks passed unmodified.
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 103 Vitest files and 1061 tests passing (1037 before; new: `CrudRules.test.ts`, a describe block in the transformer test and added assertions in the naming, rule and producer tests). `npm run test:coverage`: Statements 98.16%, Branches 92.68%, Functions 99.88%, Lines 98.72% (thresholds 97 / 90 / 99 / 98).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.66% (1944 killed, 123 timed out, 7 survived, 0 without coverage; 2074 mutants), exit 0 against the break threshold of 85. Survivors: `TestFrameworkTypeNames.ts:71`, `DotNetSolutionTransformer.ts:31` and `:53`, `DotNetModelValidator.ts:312` and `:471` (all pre-existing code this milestone did not change materially), and two in `DotNetApplicationTransformer.ts` (`:505` and `:811`, the `"command"` source argument of the expectation helper, which drops the condition text and so cannot be observed).
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true`: `smoke:dotnet` 14 passed; `smoke:build:dotnet` 5 passed (wallet totals 0, 30, 60, 98, 128 and 133; primitives 336 of 336; staleness checks passed); `smoke:generated-project:dotnet` 16 passed (3 new: replace and partial update, delete, and the error cases; the OpenAPI test also asserts `UpdateWallet`, `PatchWallet` and `DeleteWallet`). `smoke` (1), `smoke:nestjs` (3) and `smoke:java-multimodule` (1) passed. `packages/core`, `GenerateCommand.ts` (only its test changed), `profile.yaml`, `Program.cs`, every `.csproj`, the Java and NestJS packs and goldens and the workflows are unchanged. The .NET smokes run in `.github/workflows/dotnet-golden-path.yml`. Maven was not run (no Java artifact changed).
- Known limits: no `409` on update (milestone 8.12); a repeated `DELETE` answers `404`; the replace keeps the insertion position and a deleted then re-added identifier goes last; an identifier-only entity keeps a `PATCH` that always answers `400`.

## Milestone 8.11 Validation

Measured on branch `feat/dotnet-8.11-sorting` ([ADR-111](../adr/ADR-111-dotnet-sorting.md)). Closes parity gap X5; Release 3 is not complete (milestones 8.12 to 8.20 are Planned).

- Native probes (SDK 10.0.116 under the generated `global.json`, pin 10.0.115 with `latestPatch`): a repeated `string[]? sort` binds with no comma split and keeps an empty value; OpenAPI lists it as an array of strings like `filter`; `Enumerable.Order` with a comparer is stable in both directions with nulls last; `IComparable.CompareTo` on a string is culture-sensitive while `string.CompareOrdinal` is not, so text uses the ordinal comparison; `Guid.CompareTo` follows the canonical text order. `dotnet build` of the generated wallet: 0 warnings, 0 errors.
- Dry-run (exact `CREATE <path>` count), `examples/wallet-service/model.yaml`: full profile 118 CREATE (113 before); `--module build` 6; `--module core` 51; `--module infra-persistence` 70; `--module web-api` 85; `--module bootstrap` 112; `--module build --module infra-persistence` 76; `--module build --module web-api` 91; `--module build --module bootstrap` 118 (the same selections held 49, 66, 82, 107, 72, 88 and 113 before). `audited-wallet-service`, `composite-unique-service` and `nestjs-identifier-only` also plan 118. The Java and NestJS counts are unchanged.
- Templates: 5 added (118 in the `dotnet-clean-architecture` pack); `npm run build` precompiles 425 templates in 4 packs (420 before). Goldens, regenerated from the built CLI: 5 added (`SortDirection.cs`, `SortOrder.cs`, `InMemorySort.cs`, `InMemorySortTests.cs`, `SortParser.cs`), 13 changed (`PageRequest.cs`, the page query, its validator, the page use case, `WalletRepository.cs`, the presenter, the endpoints, `MessageCatalog.cs`, `PageRequestTests.cs`, the use-case, provider and endpoint page tests and `CompositionRootTests.cs`), 100 unchanged; two generations are byte-identical. Generated type names per entity: 44 (unchanged); shared reserved type names: 26 (22 before).
- Contract: `sort=<field>:<direction>`, repeatable, direction `asc` or `desc` mandatory, every attribute sortable, request order is the precedence, an absent value sorts after every present value in both directions, text compares ordinally and case-sensitively, equal keys keep the insertion order (also descending; with `efcore`, the order of the identifiers since milestone 8.27), totals do not change. Invalid input answers `400` with `sort[i]`, a catalog key and no echo. The wallet catalog holds 22 keys per locale (18 before).
- Generated tests: wallet 157 (133 before: Core 34, Infra.Persistence 41, WebApi 76, Bootstrap 6); primitives model 406 (336 before). Native totals per module selection (0, 34, 75, 110, 151 and 157) and the primitives total are asserted exactly by `smoke:build:dotnet`, from per-entity formulas.
- Coded errors: none new. No new framework namespace is used, so the three framework type-name lists are not regenerated and their staleness checks passed unmodified. Four existing endpoint and use-case assertions that compared whole `PageRequest` values now compare fields, because the record carries a list.
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 104 Vitest files and 1070 tests passing (103 and 1061 before; new: `SortRules.test.ts` and added assertions in the transformer, producer, reserved-name and localization tests). `npm run test:coverage`: Statements 98.17%, Branches 92.77%, Functions 99.88%, Lines 98.72% (thresholds 97 / 90 / 99 / 98).
- Scoped mutation run `stryker run --mutate "packages/adapter-dotnet/src/**/*.ts"`: 99.86% (2045 killed, 127 timed out, 3 survived, 0 without coverage; 2175 mutants), exit 0 against the break threshold of 85. `SortRules.ts` scores 100%. The 3 survivors are in code this milestone did not change: `DotNetSolutionTransformer.ts:31` and `DotNetModelValidator.ts:312` and `:471`.
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true`: `smoke:dotnet` 14 passed; `smoke:build:dotnet` 5 passed (wallet totals 0, 34, 75, 110, 151 and 157; primitives 406 of 406; staleness checks passed); `smoke:generated-project:dotnet` 18 passed (2 new: sorting with ties, filter and paging, and the invalid-sort cases; the OpenAPI test also pins the `sort` array parameter). `smoke` (1), `smoke:nestjs` (3) and `smoke:java-multimodule` (1) passed. `packages/core`, `GenerateCommand.ts`, `profile.yaml`, `Program.cs`, every `.csproj`, the Java and NestJS packs and goldens and the workflows are unchanged. The .NET smokes run in `.github/workflows/dotnet-golden-path.yml`. Maven was not run (no Java artifact changed).
- Known limits: a sort has no count limit and accepts a duplicated field; the in-memory repository evaluates every key of every match per request; no `409` on update or create (milestone 8.12).

## Milestone 8.12 Validation

The implementation closes parity gap X6 and finding F1 from the [.NET Parity Gap Plan](DOTNET-PARITY-GAP-PLAN.md), under [ADR-114](../adr/ADR-114-dotnet-uniqueness.md). The generated in-memory repository checks the identifier, `unique` attributes and `uniqueGroups` on create, `PUT` and `PATCH` under one write lock. Conflicts are represented by Core `ConflictException` and answered as `409` with field names only; absent values do not conflict and an entity may retain its own values on update. Soft-delete behavior was delivered in 8.18 and relational constraints in 8.17.

- Measured dry-run counts for `examples/wallet-service/model.yaml`: full profile 120 `CREATE`; `--module build` 6; `--module core` 53; `--module infra-persistence` 72; `--module web-api` 87; `--module bootstrap` 114; `--module build --module infra-persistence` 78; `--module build --module web-api` 93; and `--module build --module bootstrap` 120. The .NET pack contains 120 templates and the build precompiled 427 templates across four packs.
- Measured generated test targets: wallet totals are 0, 37, 81, 115, 159 and 167 for the build, core, infra-persistence, web-api, combined project modules and full selections; the primitives model target is 436 tests; the composite-unique-service target is 174 tests.
- The two new generated paths are `src/main/Core/Commons/Exceptions/ConflictException.cs` and `src/test/UnitTest.Core/Commons/Exceptions/ConflictExceptionTests.cs`. Goldens currently contain two added artifacts and the expected generated changes; no golden was edited as part of the smoke-count correction.
- Evidence already measured before this entry: `npm run typecheck` passed; the focused adapter/rule/transformer tests passed 73/73 in the independent run (the coordinator also recorded 102 focused tests passing); and the CLI dry-run produced the counts above. The full unit suite before the smoke-list correction had 105 files passing and 2 failing, with 1,312 tests passing and 6 failing; all failures were the two stale fixed path lists.
- After the correction, all applicable gates passed: `npm run lint`; `npm run typecheck`; `npm run build` (120 .NET templates and 427 templates across four packs); `git diff --check`; `npm test` (107 files, 1,318 tests); `npm run smoke:dotnet` (14/14); `npm run smoke:build:dotnet` (5/5, 90.70 seconds); and `npm run smoke:generated-project:dotnet` (21/21, 38.56 seconds). The native gates used the installed .NET SDK 10.0.400 and reached the generated-project assertions for the 167-test wallet and the 174-test composite project. Vitest and smoke commands required escalated execution because the sandbox rejected worker creation with `spawn EPERM`; no gate was skipped. Maven was not run because this milestone changes only the .NET Golden Path.

## Milestone 8.13 Validation

Milestone 8.13 closes repository-hygiene gap X7 under [ADR-116](../adr/ADR-116-dotnet-generated-repository-hygiene.md). The `build` module now emits a selection-scoped, model-derived `README.md` beside the tightened static `.gitignore`. The README derives endpoint operation names and paths from the transformed entity web model, and documents health checks/OpenAPI only for selections containing the generated host.

- Measured dry-run counts for `examples/wallet-service/model.yaml`: full profile 121 CREATE (120 before); `--module build` 7 (6 before); `--module core` 53; `--module infra-persistence` 72; `--module web-api` 87; `--module bootstrap` 114; `--module build --module infra-persistence` 79; `--module build --module web-api` 94; and `--module build --module bootstrap` 121. The .NET pack contains 121 templates and the build precompiled 428 templates across four packs.
- The new generated artifact is `README.md`; the existing golden `.gitignore` remains stored as `gitignore` to avoid activating ignore rules over the golden tree. The wallet and primitives generated test targets remain 167 and 436.
- The README documents only the selected modules and current capabilities: SDK/TFM, in-memory persistence, `en`/`pt-BR`, paging/filtering/sorting, CRUD and HTTP 409 conflicts. It contains no Docker, CORS, CI, `.env` or relational-persistence claims. The `.gitignore` covers build/test/coverage/NuGet/IDE/OS artifacts without ignoring project configuration files.
- Goldens were regenerated from the built CLI; two generations were byte-identical. `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, `npm run smoke:dotnet`, `npm run smoke:build:dotnet` and `git diff --check` are the required evidence for this milestone. Maven was not run because Java artifacts are unchanged.

## Milestone 8.14 Validation

Milestone 8.14 closes environment-configuration gap X8 and the K1 OpenAPI exposure finding under [ADR-117](../adr/ADR-117-dotnet-environment-configuration-and-cors.md). The .NET Bootstrap now emits base and Development settings, the Web API owns configuration-driven CORS, and OpenAPI mapping is restricted to Development while service registration remains unconditional.

- Measured dry-run counts for `examples/wallet-service/model.yaml`: full profile `122` CREATE; `--module build` `7`; `--module core` `53`; `--module infra-persistence` `72`; `--module web-api` `87`; `--module bootstrap` `115`; `--module build --module infra-persistence` `79`; `--module build --module web-api` `94`; and `--module build --module bootstrap` `122`. The .NET pack contains `122` templates and the build precompiled `429` templates across four packs.
- The only new artifact is `src/main/Bootstrap/appsettings.Development.json`; both generated settings files keep `AllowedHosts: "*"` and `Cors:AllowedOrigins: []`. The six affected existing goldens and the new golden were regenerated from the built CLI; the generated inventory is `122/122` with zero missing or duplicate targets.
- CORS is absent from the service and pipeline when the list is empty, uses exact `WithOrigins` matches for explicit origins, accepts only the lone `"*"` through `AllowAnyOrigin`, never enables credentials, and rejects a wildcard mixed with an explicit origin. `AddOpenApi` is unconditional; `MapOpenApi` is Development-only, producing 200 in Development and 404 in Production.
- Generated wallet/native test targets remain `167` and `436` for wallet/primitives. `npm test` passed with `107` files and `1320` tests; `smoke:dotnet` passed `14/14`, `smoke:build:dotnet` passed `5/5`, and `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` passed `22/22`. The latter exercised exact-origin, lone-wildcard and mixed-list CORS behavior plus Development/Production OpenAPI behavior. Lint, typecheck, build and `git diff --check` passed; no dependency installation or commit was performed.

## Milestone 8.15 Validation

Milestone 8.15 closes container-packaging gap X9 under [ADR-118](../adr/ADR-118-dotnet-container-packaging.md). The `build` module now emits a multi-stage Dockerfile, `.dockerignore` and version-free Compose file. The adapter prepares all container coordinates and derives production project copies from `PROJECTS_BY_MODULE`; the generated Dockerfile publishes Bootstrap, runs as UID/GID `10001`, exposes port `8080` and probes `/health-check/ready`. The image name is normalized by a pure adapter function without changing general model validation. The generated README documents Docker only when `bootstrap` is selected.

- Measured CLI counts for `examples/wallet-service/model.yaml`: full profile `125` CREATE; `--module build` `10`; `--module core` `53`; `--module infra-persistence` `72`; `--module web-api` `87`; `--module bootstrap` `115`; `--module build --module infra-persistence` `82`; `--module build --module web-api` `97`; and `--module build --module bootstrap` `125`. The build+core partial smoke emits `63` files. The .NET pack contains `125` templates and the build precompiled `432` templates across four packs.
- The three new generated artifacts are `Dockerfile`, `.dockerignore` and `docker-compose.yml`; the golden `.dockerignore` is stored dotless as `build/dockerignore`. The generated inventory is `125/125` with zero missing or duplicate targets. Goldens were copied from the built CLI output, and two full generations were byte-identical.
- `smoke:container:dotnet` is structural and runs in the default unit project. It validates full, build-only, build+core and build+bootstrap selections, production `.csproj` copies, the real `<rootNamespace>.Bootstrap.dll` entrypoint, `8080`, `/health-check/ready`, non-root ownership, Compose, `.dockerignore` descriptors and the partial-selection distinction. The existing .NET workflow runs this smoke; no new workflow was created.
- The final gates passed: `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check`, `npm test` (`109` files, `1328` tests), `npm run smoke:dotnet` (`14/14`), `npm run smoke:container:dotnet` (`1/1`), `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet` (`5/5`) and `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` (`22/22`).
- Docker client/server metadata was detected (`docker version` 26.1.2), but `docker info` fails with `E_ACCESSDENIED` while creating the WSL instance. No `docker build`, `docker compose` or container run was executed or claimed. Real image verification remains pending for CI / milestone 8.16. Maven was not run because this milestone changes only the .NET Golden Path.

## Milestone 8.16 Validation

Milestone 8.16 closes generated-CI gap X10 and ADR-101 open decision 15 under [ADR-119](../adr/ADR-119-dotnet-generated-continuous-integration.md). Complete .NET selections now emit `.github/workflows/dotnet-ci.yml`; it installs the SDK from `global.json`, restores/builds/tests the solution, applies the explicit NuGet Audit policy, builds the container and polls `/health-check/ready`. The workflow is omitted from partial selections without both `build` and `bootstrap`.

- Measured CLI counts for `examples/wallet-service/model.yaml`: full profile `126` CREATE; `--module build` `10`; `--module core` `53`; `--module infra-persistence` `72`; `--module web-api` `87`; `--module bootstrap` `115`; `--module build --module core` `63`; `--module build --module infra-persistence` `82`; `--module build --module web-api` `97`; and `--module build --module bootstrap` `126`. The .NET pack contains `126` templates and the build precompiled `433` templates across four packs.
- The new generated artifact is `.github/workflows/dotnet-ci.yml`; the existing build artifacts now also carry explicit NuGet audit sources and properties. Full generated output and goldens contain `126/126` files with no duplicate targets, and two full generations are byte-identical.
- The generated workflow uses SHA-pinned `actions/checkout` and `actions/setup-dotnet`, `global-json-file: global.json`, `dotnet test --solution --no-build --no-restore --no-ansi`, `AuditPipeline=true` on restore/build, loopback-only Docker publishing, bounded readiness polling and guaranteed container cleanup. It blocks `NU1900`, `NU1903`, `NU1904` and `NU1905`; `NU1901` and `NU1902` remain visible warnings.
- `smoke:container:dotnet` now validates the workflow YAML, action pins, solution commands, Audit properties, partial-selection omission and the real image gate when `CODEGEN_REQUIRE_DOCKER_SMOKE=true`. The repository `.NET Golden Path` workflow sets that flag, so CI is the first real Docker build/run verification after the local WSL daemon limitation.
- Coordinator gates passed locally: `npm run lint`, `npm run typecheck`, `npm run build`, `git diff --check`, `npm test` (`109` files, `1329` passed, `1` skipped), `npm run smoke:dotnet` (`14/14`), structural `npm run smoke:container:dotnet` (`1/1`, Docker case skipped), `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet` (`5/5`) and `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` (`22/22`). The real Docker case is intentionally delegated to the repository workflow because local `docker info` fails with WSL `E_ACCESSDENIED`. Maven is not applicable because this milestone changes only the .NET Golden Path.

## Milestone 8.17 Validation

Milestone 8.17 closes relational-persistence gap X11 and decisions XD1--XD3 under [ADR-120](../adr/ADR-120-dotnet-relational-persistence.md). The .NET profile now accepts `persistence=memory` (the default) or `persistence=efcore`. The relational variant keeps technology-specific behavior in `Infra.Persistence`, targets PostgreSQL through EF Core/Npgsql, uses SQLite in-memory for generated integration tests, and deliberately generates no migrations or `dotnet ef` workflow.

- Measured CLI counts for `examples/wallet-service/model.yaml`: default full profile `126` CREATE operations; default module counts `build` `10`, `core` `53`, `infra-persistence` `72`, `web-api` `87`, `bootstrap` `115`; EF Core full profile `129`; EF Core module counts `build` `10`, `core` `53`, `infra-persistence` `74`, `web-api` `87`, `bootstrap` `118`. Selecting `persistence=memory` is byte-identical to omitting the option. The .NET pack contains `139` templates and the build precompiled `446` templates across four packs.
- The EF Core variant adds the generated `ApplicationDbContext`, asynchronous parameterized repository, SQLite test-database fixture and EF Core web factory; its Compose file declares PostgreSQL `18-alpine`, a `pg_isready` health check and an app dependency on `service_healthy`. Generated `Core` and the semantic model/IR remain free of EF/provider references.
- Default and EF Core full goldens were regenerated from the built CLI and compare byte-for-byte with fresh output. Two runs are deterministic for both options; the default golden has 126 files and the EF Core golden has 129 files. The adapter suite passed `26/26`, the EF Core structural smoke passed `2/2`, and the default and EF Core golden integrations passed `8/8` and `7/7`.
- `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` (`111` files, `1340` passed, `1` skipped), `npm run test:coverage` (98.08% statements, 93.35% branches, 99.29% functions, 98.68% lines) and `git diff --check` passed. The generated EF Core wallet project restored successfully, built with `0` warnings and `0` errors, and passed `167/167` native tests. Docker runtime verification was not run because local `docker info` remains blocked by WSL `E_ACCESSDENIED`; the generated workflow remains the environment-gated verification for the PostgreSQL/Compose runtime.

## Milestone 8.18 Validation

Milestone 8.18 closes soft-delete and restore gap X12 under [ADR-121](../adr/ADR-121-dotnet-soft-delete-and-restore.md). Both persistence options now retain deleted rows as tombstones, hide them from ordinary reads, expose explicit deleted-only routes, and restore them with conflict-safe identifier and business-uniqueness semantics.

- Measured CLI counts for `examples/wallet-service/model.yaml`: default full profile `153` CREATE operations; default module counts `build` `10`, `core` `72`, `infra-persistence` `97`, `web-api` `108`, `bootstrap` `142`; `build+core` `82`, `build+infra-persistence` `107`, `build+web-api` `118`, and `build+bootstrap` `153`. The EF Core full profile is `156`; its `infra-persistence` and `bootstrap` selections are `99` and `145`. The pack precompiles `166` templates across four packs.
- The generated contract adds `DELETE` tombstones, `GET /{entities}/deleted`, `GET /{entities}/deleted/{id}`, and `POST /{entities}/{id}/restore`. Identifiers remain reserved by tombstones; active unique attributes and groups are reusable while deleted, and restore rejects active collisions with `409`.
- Default and EF Core goldens were regenerated from the built CLI and compare byte-for-byte with fresh output. Their inventories are `153` and `156` files, respectively; the focused adapter/golden suite passed `29` files and `568` tests, the generation smoke passed `14/14`, persistence passed `2/2`, and structural container packaging passed `1/1` with its Docker case skipped.
- Generated memory output restored and built with `0` warnings and `0` errors and passed `174/174` native tests. Generated EF Core output restored and built with `0` warnings and `0` errors and passed `173/173` native tests. CI/CD was not awaited; Docker runtime remains environment-gated by the generated workflow.

## Milestone 8.19 Validation

Milestone 8.19 closes auditing gap X13 and decision XD7 under [ADR-122](../adr/ADR-122-dotnet-auditing.md). The .NET profile now accepts `audited: true` per entity. Core owns `IClock`; Bootstrap adapts the BCL `TimeProvider`; create/update/PATCH use one clock read per operation, persistence preserves `CreatedAt`, responses expose timestamps read-only, and requests and tombstones remain timestamp-free.

- Measured audited wallet counts are `156` CREATE operations for memory and `159` for EF Core. Audited module counts are memory `build` `10`, `core` `73`, `infra-persistence` `98`, `web-api` `109`, `bootstrap` `145`; EF Core `infra-persistence` `100` and `bootstrap` `148`. The .NET pack contains `169` templates and the build precompiled `476` templates across four packs.
- Audited golden trees were regenerated from the built CLI and contain `156` and `159` files; their integrations pass `14/14`. The non-audited golden trees remain byte-identical and pass `29/29`; `smoke:dotnet` passes `14/14`.
- `smoke:auditing:dotnet` passes `3/3`, including native generated memory tests `171/171` and EF Core tests `170/170`; it is also an explicit step in the repository .NET workflow. The container builder uses the published `10.0-alpine` SDK image tag, while `global.json` retains the `10.0.115` SDK minimum with `latestFeature` roll-forward. `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` (`114` files, `1,357` passed, `1` skipped) and `git diff --check` passed. CI/CD was not awaited; Docker runtime remains environment-gated by the generated workflow.

## Milestone 8.20 Validation

Milestone 8.20 closes module-boundary gap X14 and decision XD8 under [ADR-123](../adr/ADR-123-dotnet-module-boundary-gate.md). The gate remains repo-side: it does not generate an architecture-test project, and it exercises the existing .NET smoke against every module selection, persistence option, and audited model variant.

- The boundary matrix generated `24` temporary trees: `20` partial selections (`5` module selections x `2` persistence options x `2` model variants) plus `4` full profiles. Expected partial counts are ordinary memory `10/72/97/108/142`, ordinary EF Core `10/72/99/108/145`, audited memory `10/73/98/109/145`, and audited EF Core `10/73/100/109/148` for `build/core/infra-persistence/web-api/bootstrap`; full counts are ordinary `153/156` and audited `156/159` for memory/EF Core.
- Every full profile contains the expected `8` `.csproj` paths and `.slnx` project list. The gate compares the exact allowed `ProjectReference` graph, forbids outward production imports from Core, Infra.Persistence, and WebApi, allows EF Core imports only in EF Core Infra.Persistence, and rejects `TimeProvider` outside Bootstrap.
- Three temporary negative mutations are asserted: a direct WebApi -> Infra.Persistence `ProjectReference`, a WebApi source import of an Infra.Persistence namespace, and a non-EF `Microsoft.Extensions` import in EF Core persistence. All are detected, then the generated trees are removed.
- `npm run typecheck`, `npm run build`, `npm test` (`114` files, `1,358` passed, `1` skipped), `npm run smoke:dotnet` (`15/15`), `npm run smoke:build:dotnet` (`5/5`), `npm run smoke:persistence:dotnet` (`2/2`), `npm run smoke:auditing:dotnet` (`3/3`) and `git diff --check` passed. The generated template pack and goldens were not changed; CI/CD was not awaited.

## Milestone 6.52 Validation

Milestone 6.52 gives every page of `java-spring-clean-multimodule` a total order ([ADR-137](../adr/ADR-137-java-stable-page-order.md)). Run context: main workspace, Windows, base commit `1c47c9d`; date: 2026-12-23. CI is pending.

- **Effect on clients.** Without a `sort`, a regenerated application returns the records in the order of their identifiers. On H2 it returned them in insertion order before, which no contract promised. With a `sort`, records that tie are now ordered by the identifier. The schema does not change.
- **Defect.** In `customer-order-service` generated from `1c47c9d`, with 100 records and three distinct values in the sorted attribute, page walks on H2 repeated 16 to 36 records and missed as many: active, deleted and by-parent pages. Generated from this change, they repeat and miss none. Without a `sort` the defect was not reproduced on H2.
- **Output.** The 17 models of `examples` and `tests/fixtures` were generated from `1c47c9d` and from this change, for every profile, persistence option and .NET single module: 31,193 files with the same names, of which 87 differ, all of `java-spring-clean-multimodule`: gateway providers, the page request mapper, its tests and the paging persistence tests. The other profiles are byte-identical. In the goldens 9 files change, 84 lines added and 28 removed, written by the CLI. The dry-run counts and the 503 templates do not change.
- **Generated tests.** The complete suites pass: `wallet-service` 230 (225 before) and `customer-order-service` 341 (335 before, derived from the 6 new tests). The new page tests fail with the previous mapper and provider.
- **Types.** The page tests pass for identifiers of type uuid, string, int32, int64, decimal, date and datetime, and with a tied attribute of each of the eight types. An entity with a boolean identifier cannot hold the five records of the test, so all 6 of its tests fail; the 4 older ones already failed.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`179` files, `2,508` passed, `1` skipped); coverage passed its thresholds (statements 99.53%, branches 97.41%, functions 99.93%, lines 99.69%). With Maven required, the Java multi-module smokes `maven-reactor` (`6/6`), `paging-runtime`, `querydsl-filter-paging-runtime`, `jpa-paging`, `http-relationship` (`2/2`), `archunit` and `mutation` passed.
- Mutation testing of the two changed sources detects 99 of 100: all 82 mutants of `createJavaPagingPersistenceTestModel.ts` and 17 of 18 in `JavaTiedSortAttributeRule.ts`. The survivor replaces the empty default of `uniqueGroups` with a group that names no attribute, which changes nothing.
- Left for CI: the other Java smokes, including the Testcontainers one with PostgreSQL, and Linux.
- Not verified: the page order, the text order, the position of nulls and the query plans on PostgreSQL.

## Milestone 8.29 Validation

Milestone 8.29 gives a `sort` on text one order with `efcore`, whatever the collation of the PostgreSQL database ([ADR-120](../adr/ADR-120-dotnet-relational-persistence.md#text-order), [ADR-111](../adr/ADR-111-dotnet-sorting.md)). Run context: main workspace, Windows, base commit `74493ae`; date: 2026-12-23. CI passed on commit `9a06d31`: Continuous Integration (run 51416688445), .NET Golden Path (51416688308), NestJS Golden Path (51416688668) and Java Golden Paths (51416688761).

- **Effect on clients.** An `efcore` application on a database with a linguistic collation returns another text order after it is regenerated: `B` before `a`, and punctuation by its code. A database that compares bytes, such as the default one of `postgres:18-alpine`, returns the same order as before. The schema does not change.
- **Output.** The 17 models of `examples` and `tests/fixtures` were generated from `74493ae` and from this change, for every profile, persistence option and .NET single module: 31,193 files with the same names, of which 68 differ, all of them `efcore` repositories of entities with text or READMEs of models with text. The `memory`, Java and NestJS files are byte-identical. In the goldens only `dotnet-clean-architecture-efcore-relationships` changes: 3 of 382 files, 11 lines added and 5 removed, written by the CLI.
- **PostgreSQL.** `smoke:postgresql:dotnet` passed on a local PostgreSQL 18.7 (`postgres:18-alpine`, a temporary container) with the server required: 5 of 5 tests of the application, and the 18 lock and race tests with their three controls. The new test takes about 0.5 s. The same test in an application generated from `74493ae` fails, and the other four pass.
- **Measured on that server.** The database created with ICU `en-US` sorts `a B c D`, and with `COLLATE "C"` `B D a c`; the default database already sorts `B D a c`. `C` gave the order of the UTF-8 bytes, with U+1F600 after U+FF01. The default collation distinguishes two spellings of one letter, also in a database whose locale ignores case and accents.
- **Indexes,** on 20,000 rows of an ICU database: the default page of a text identifier reads its primary key index (less than 0.1 ms), and would sort the table if the query named `C` there (4.9 ms). A `sort` on a required `unique` text used its index before (less than 0.1 ms) and now sorts the rows (5.1 ms; the count of the page takes 1.9 ms); with the index the README describes it uses that one. An optional text is sorted in every case.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`178` files, `2,499` passed, `1` skipped); coverage passed its thresholds (statements 99.53%, branches 97.4%, functions 99.93%, lines 99.69%). The golden (`16/16`), persistence (`2/2`), auditing (`3/3`), build (`8/8`) and generated project (`27/27`) smokes passed with the SDK required; the container smoke passed without its Docker case.
- Mutation testing of the two changed sources detects 1,095 of 1,111 (98.56%), none by timeout: all 10 mutants of `TextOrderRules.ts`, and 1,085 of 1,101 in `DotNetApplicationTransformer.ts`. Its 15 survivors and the one mutant without coverage are in lines this milestone did not change.
- Verified in CI, on Linux: the PostgreSQL smoke (`2/2`) and the other .NET smokes. The container smoke with its Docker case (`2/2`) ran only there.
- Not verified: the text order of NestJS with TypeORM and of Java, read in their generated code only.

## Milestone 8.31 Validation

Milestone 8.31 makes the names that the .NET validator accepts compile, or rejects them ([ADR-136](../adr/ADR-136-dotnet-compilable-names.md)). Run context: main workspace, Windows, base commit `a782b1f`; date: 2026-12-23. CI passed on commit `9282ebf`: Continuous Integration (run 51371359711), .NET Golden Path (51371359713), NestJS Golden Path (51371359886) and Java Golden Paths (51371359787).

| Golden tree | Files | Files changed | Lines changed |
| --- | --- | --- | --- |
| `dotnet-clean-architecture` | 153 | 4 | 14 |
| `dotnet-clean-architecture-audited` | 156 | 6 | 16 |
| `dotnet-clean-architecture-efcore` | 156 | 6 | 16 |
| `dotnet-clean-architecture-efcore-audited` | 159 | 8 | 18 |
| `dotnet-clean-architecture-relationships` | 254 | 7 | 27 |
| `dotnet-clean-architecture-efcore-relationships` | 382 | 18 | 50 |

- **Output.** The goldens were written from the CLI. Without the prefix `global::` the 141 changed lines equal the previous ones. The 17 models of `examples` and `tests/fixtures` were generated from `a782b1f` and from this change, for every profile, persistence option and, in .NET, single module (31,193 files): the same models are accepted, the same files are generated, and the Java and NestJS files are byte-identical.
- **How the names were found.** Before the change, 9,334 public type names of the referenced assemblies and every identifier of the generated source were declared as root segments and as features of generated projects, 894 names ran as entities and 995 as attributes in full projects. Every segment that failed is an identifier of the source, or one plus `Attribute`.
- **Only names that fail are rejected**, apart from those that fail only with `efcore`. For segments, the names newly rejected were compared with the names that failed in a build, in seven kinds of project; for entities, with the names that a file sees next to the entity, in ten positions among related entities and four combinations of auditing. Eleven border cases were built, for example `CreateEeeUseCase` as a sibling of `Eee`, which compiles, and as its child, which does not.
- **Gates.** With `DbCommand` or `Database` removed from the rejected names, the native gate and the integration test failed, each naming the conflict.
- `npm run build` (503 templates precompiled), `npm run typecheck`, `npm run lint` and `npm test` passed (`177` files, `2,489` passed, `1` skipped); coverage passed its thresholds (statements 99.53%, branches 97.4%, functions 99.93%, lines 99.69%). The golden (`16/16`), persistence (`2/2`), auditing (`3/3`), build (`8/8`) and generated project (`27/27`) smokes passed with the SDK required; the container smoke passed without its Docker case.
- Mutation testing of the four changed or new adapter sources detects 1,309 of 1,318 (99.32%), none by timeout; `NameCollisionValidation.ts`, changed after the first run, was measured again alone. None of the 9 survivors changes a result: three checks for an absent `plural` in `DotNetModelValidator.ts`, which the name check accepts anyway, three empty lists that would receive an unknown name, and three anchors of the patterns that select namespaces.
- Verified only in CI, on Linux: the PostgreSQL smoke (`2/2`) and the container smoke with its Docker case (`2/2`). The build (`8/8`) and generated project (`27/27`) smokes passed there too.
- Not covered by a gate: the names of framework packages in entity position, which need the manual audit.

## Milestone 8.26 Validation

Milestone 8.26 releases many-to-one relationships in the .NET Golden Path: `dotnet-clean-architecture` declares `relationships.many-to-one` ([ADR-131](../adr/ADR-131-capability-driven-relationship-guard.md)), and names that would not compile only because a model has relationships are rejected ([ADR-135](../adr/ADR-135-dotnet-relationship-rules.md#rejected-names)). Run context: main workspace, Windows, base commit `f359f14`; date: 2026-12-23. CI passed on commit `6ba5d93`: Continuous Integration (run 51332358716), .NET Golden Path (51332358539), NestJS Golden Path (51332358526) and Java Golden Paths (51332358738).

| Model | Files `memory` / `efcore` | Tests `memory` | Tests `efcore` |
| --- | --- | --- | --- |
| `examples/customer-order-service` | 254 / 259 | 321 passed | 325 passed, 2 skipped without PostgreSQL |
| `dotnet-relationships-rich-model.yaml` | 464 / 472 | 617 passed | 614 passed, 8 skipped without PostgreSQL |
| `dotnet-postgresql/relationships.yaml` | 374 / 382 | not run in this milestone | 500 passed, 10 skipped without PostgreSQL |

- **Output without relationships is byte-identical.** The 17 models of `examples` and `tests/fixtures` were generated from `f359f14` and from this change, for every profile, persistence option and, in .NET, single module: 16,318 files of the models without relationships are equal. The 5 relationship models of the previous milestones give, through the CLI, the 3,237 files the in-memory overlay gave at `f359f14`.
- **Partial selections.** `GEN001` still rejects the example for `build`, `core`, `infra-persistence` and `web-api` alone, and for `build` with the last two; nothing is written. `bootstrap` requires the other three modules, so alone it is accepted (243 and 248 files).
- **Goldens.** Two new trees with 254 and 382 files, written by the CLI and equal to a second generation; the four existing trees do not change.
- **Rules over HTTP.** `smoke:generated-project:dotnet` starts the example with `memory` and checks its relationship rules. With a wrong expectation put in on purpose the test failed, and left neither the server nor the project behind (Windows).
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`175` files, `2,196` passed, `1` skipped); coverage passed its thresholds (statements 99.52%, branches 97.32%). The golden (`16/16`), persistence (`2/2`), auditing (`3/3`), build (`7/7`) and generated project (`25/25`) smokes passed with the SDK required; the container smoke passed without its Docker case. Mutation testing of the three changed adapter sources detects 390 of 393 (99.24%), 164 of them by timeout; the 3 survivors add an unknown name to an empty list, which nothing matches.
- Verified only in CI: `smoke:postgresql:dotnet` passed both tests on a real PostgreSQL server, and the rules over HTTP passed on Linux. Locally no PostgreSQL server was used, so that smoke skipped both tests, and with `CODEGEN_REQUIRE_POSTGRES_SMOKE=true` failed both for the missing connection, as designed.
- Not verified: the Docker image and the Compose stack of a relationship application were not run, nor was the `efcore` application started over HTTP.

## Milestone 8.30 Validation

Milestone 8.30 makes the Test step of the generated .NET workflow name the configuration its Build step compiles, under [ADR-119](../adr/ADR-119-dotnet-generated-continuous-integration.md#build-configuration), and adds the native gate that was missing. Run context: main workspace, Windows, base commit `744646c`; date: 2026-12-23. CI passed on commit `6484636`, which adds only documentation to the milestone commit `2b173b5`: Continuous Integration (run 51256063710) and .NET Golden Path (51256063862). The path filters of the Java and NestJS workflows exclude this change.

| Test command on a clean checkout | `memory` | `efcore` |
| --- | --- | --- |
| before, no configuration | 0 tests, exit 1 | 0 tests, exit 1 |
| after, `--configuration Release` | 174 passed | 178 passed |

- Against `744646c`, 9 models in both options and the partial selections of the 4 models without relationships were generated (6,371 files). Only `dotnet-ci.yml` of a complete selection differs, by that one argument. The `efcore` output of the 5 relationship models, which named the configuration already, is byte-identical. The 4 workflow goldens were regenerated from the built CLI.
- `smoke:build:dotnet` gains one test per persistence option (`7/7`), about 32 s together. It runs the commands of the generated workflow file itself. With the previous generator both fail, with `Zero tests ran`.
- Checked and correct: the commands of the generated README, which build and test in `Debug`; the Dockerfile, which publishes `Release` and runs no test; and the partial selections, which get no workflow.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`172` files, `2,157` passed, `1` skipped), 2 tests of them new. The golden (`15/15`), persistence (`2/2`), auditing (`3/3`) and generated project (`24/24`) smokes passed; the container smoke passed without its Docker case. Mutation testing of the changed producer detects 168 of 185 (90.81%), with no survivor in the changed lines.
- Not verified: GitHub Actions did not run a generated workflow, and its container steps were not run.

## Milestone 8.25 Validation

Milestone 8.25 makes the `efcore` persistence of the .NET Golden Path keep an active parent for every active record under [ADR-135](../adr/ADR-135-dotnet-relationship-rules.md): the checks of milestone 8.24 in one database transaction with row locks, a foreign key with its index, and race tests on PostgreSQL in the generated application. `GEN001` rejected relationship models until milestone 8.26, so the models below were generated through an in-memory overlay of the profile. Run context: main workspace, Windows, base commit `188602f`; date: 2026-12-22. CI passed on commit `744646c`: Continuous Integration (run 51235146520), .NET Golden Path (51235146309), NestJS Golden Path (51235146727) and Java Golden Paths (51235146396).

| Model (`efcore`) | Files before | Files after | Tests before | Passed without a server | Skipped | Passed with PostgreSQL |
| --- | --- | --- | --- | --- | --- | --- |
| `examples/customer-order-service` | 253 | 259 | 313 | 325 | 2 | 327 |
| `dotnet-relationships-rich-model.yaml` | 457 | 472 | 578 | 614 | 8 | 622 |
| `dotnet-relationships-strings-model.yaml` | 253 | 259 | 288 | 300 | 2 | 302 |
| `dotnet-relationships-audited-model.yaml` | 256 | 262 | 319 | 331 | 2 | 333 |
| diamond (scratch model) | 367 | 382 | 468 | 504 | 10 | 514 |
| a parent of every identifier type except boolean (scratch model) | 835 | 859 | not measured | 1,029 | 14 | 1,043 |

- Every solution builds with 0 warnings and no test fails. An application gains 3 files and 4 tests; each relationship gains 3 files, 6 persistence tests, 2 HTTP tests and 2 race tests, plus one more race test where child and parent have a parent record in common.
- Against `188602f`, 12 models generate byte-identical `memory` output, and the 5 models without relationships generate byte-identical `efcore` output. No golden changed.
- `smoke:postgresql:dotnet` passed (`2/2`) on a temporary local PostgreSQL 18.7 (`postgres:18-alpine`, 512 MB) in 70 s to 122 s, three rebuilds for its controls included. The 10 generated race tests and the 8 fixed interleavings of the diamond passed 25 times out of 25, in 8 s to 13 s each, without an orphan or a deadlock. No database was left behind.
- Controls on PostgreSQL: without `FOR UPDATE`, 5 of the 6 interleavings of a child and the deletion of its parent leave an orphan and the sixth does not wait, and 4 of the 10 generated race tests fail; with the rows of one table unsorted, or two tables in the opposite order, PostgreSQL reports `40P01`. The generated race tests find a wrong order in the creation of a child or the update of its parent, but not in the update of a child; the fixed interleavings do.
- Controls on SQLite, over the 146 persistence tests of the diamond that run without a server: no parent check fails 6, no child check 2, no cleared change tracker 4, no transaction 2, no foreign key 4, the former catch of every database error 7, and **no locks 0**, which is why the PostgreSQL tests exist.
- The SQL of the generated README was run on 4 generated schemas after dropping every foreign key column. The columns, indexes and constraints were then the same as EF Core creates.
- Found in this milestone: the generated CI workflow tested without the `Release` configuration it builds, so on a clean checkout it ran no test and failed. This milestone corrected it only for applications with generated race tests; [milestone 8.30](#milestone-830-validation) corrected the others.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`172` files, `2,155` passed, `1` skipped), 30 tests of them new. The golden integration tests passed unmodified. `npm run smoke:dotnet` (`15/15`), `npm run smoke:persistence:dotnet` (`2/2`), and, with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`, `npm run smoke:auditing:dotnet` (`3/3`), `npm run smoke:build:dotnet` (`5/5`) and `npm run smoke:generated-project:dotnet` (`24/24`) passed. Mutation testing of the 8 changed adapter files with mutants detects 2,051 of 2,096 (97.85%); in the changed lines only equivalent mutants remain.
- The restore, build and test commands of the generated workflow passed in order on a clean diamond application (514 passed), and its test command fails without a server (10 failed). Not verified: the workflow itself was not run by GitHub Actions, only parsed as YAML, and the Compose stack of a relationship model was not started; its file is identical to that of `188602f`.

## Milestone 8.28 Validation

Milestone 8.28 corrects the database errors of the `efcore` persistence of the .NET Golden Path and adds a PostgreSQL gate, under [ADR-120](../adr/ADR-120-dotnet-relational-persistence.md#database-errors). Only a unique violation (SQLSTATE `23505`) is a `409`; every other failure of a save is a logged `500`. Run context: main workspace, Windows, base commit `fb1fb70`; date: 2026-12-22. CI passed on commit `dc1f23b`: Continuous Integration (run 51221186590), .NET Golden Path (51221186616), NestJS Golden Path (51221186574) and Java Golden Paths (51221186674).

| Model (`efcore`) | Files | Tests before | Tests after |
| --- | --- | --- | --- |
| `examples/wallet-service` | 156 | 176 | 178 |
| `examples/audited-wallet-service` | 159 | 177 | 179 |
| `examples/customer-order-service` | 253 | 309 | 313 |
| `dotnet-relationships-rich-model.yaml` | 457 | 570 | 578 |
| diamond (scratch model) | 367 | 462 | 468 |
| `dotnet-postgresql/model.yaml` (new) | 156 | none | 190 |

- Every solution builds with 0 warnings and no test is skipped or fails. Each entity gains two tests.
- Against `fb1fb70`, 10 models generate the same files. The 2,551 `memory` files are byte-identical; each `efcore` application changes `EfCoreTestDatabase.cs` and, per entity, `<Entity>Repository.cs` and `Create<Entity>ProviderTests.cs`. The 6 changed goldens, 3 in each `efcore` tree, were regenerated from the built CLI.
- `smoke:postgresql:dotnet` passed on a temporary local PostgreSQL 18.7 (`postgres:18-alpine`, 512 MB) in about 20 s. Its 4 tests take under 4 s and passed 10 times in a row; no database was left behind.
- Negative controls on that server, each in a throwaway copy of the generated project, fail exactly one of the 4 tests: the former filter that caught every `DbUpdateException` (missing column), no UTC converter (date with an offset), and no final order by identifier (`EXPLAIN` shows a sequential scan). The smoke itself fails without a connection when it is required, with a server that does not answer, and with one skipped test; without a connection and without the flag it is skipped with the reason.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`170` files, `2,125` passed, `1` skipped), 3 tests of them new. `npm run smoke:dotnet` (`15/15`), `npm run smoke:persistence:dotnet` (`2/2`), and, with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`, `npm run smoke:auditing:dotnet` (`3/3`), `npm run smoke:build:dotnet` (`5/5`) and `npm run smoke:generated-project:dotnet` (`24/24`) passed. `smoke:container:dotnet` was not run with Docker. Stryker was not run: no adapter source changed.
- The new job `dotnet-postgresql` passed in CI in about one minute, including the authenticated pull of its service image.

## Milestone 8.27 Validation

Milestone 8.27 corrects the page order and the storage of dates and times in the `efcore` persistence of the .NET Golden Path, under [ADR-107](../adr/ADR-107-dotnet-pagination-and-filtering.md), [ADR-111](../adr/ADR-111-dotnet-sorting.md) and [ADR-120](../adr/ADR-120-dotnet-relational-persistence.md). Without a `sort`, `memory` lists by insertion and `efcore` by identifier; the identifier is also the last key of every `efcore` sort. Run context: main workspace, Windows, base commit `6901238`; date: 2026-12-22. CI passed on commit `3069f2d`: Continuous Integration (run 51205044879), .NET Golden Path (51205044846), NestJS Golden Path (51205044942) and Java Golden Paths (51205044913).

| Model (`efcore`) | Files | Tests before | Tests after |
| --- | --- | --- | --- |
| `examples/wallet-service` | 156 | 173 | 176 |
| `examples/audited-wallet-service` | 159 | 174 | 177 |
| `examples/composite-unique-service` | 156 | 180 | 183 |
| `examples/customer-order-service` | 253 | 303 | 309 |
| `dotnet-relationships-rich-model.yaml` | 457 | 558 | 570 |
| `dotnet-relationships-strings-model.yaml` | 253 | 278 | 284 |
| `dotnet-relationships-audited-model.yaml` | 256 | 308, 4 fail | 315 |
| diamond (scratch model) | 367 | 453 | 462 |
| every attribute type (scratch model) | 339 | 403, 3 fail | 413 |
| boolean, date, datetime, decimal and int64 identifiers (scratch model) | 516 | 584, 8 fail | 601, 1 fails |

- No test is skipped. The remaining failure is a generated test for a boolean identifier, `SortsBeforeSlicingWithoutChangingTheTotals`, which also fails with `memory` and is a follow-up in the [ROADMAP](../../ROADMAP.md). Every other solution builds with 0 warnings; the identifier model keeps its 2 earlier `xUnit2004` warnings.
- Against a clean build of `6901238`, 16 models generate the same files. The 4,021 `memory` files are byte-identical; each `efcore` application changes 2 files and 4 per entity. The 12 changed goldens, 6 in each `efcore` tree, were regenerated from the built CLI. Dry-run counts are unchanged.
- Negative controls, each fix removed from a throwaway copy of the generated project (provider suites of the every-type and audited models, 122 and 87 tests): no final order, 11 and 6 fail; no order without a `sort`, 10 and 6; no tiebreaker with a `sort`, 1 and 0; no UTC converter, 1 and 3; a converter that keeps the local time, 1 and 1; no offset guard, 6 and 4. SQLite cannot show the missing tiebreaker for an integer identifier, so `tests/integration/DotNetPageOrder.integration.test.ts` pins it and fails when it is removed.
- The PostgreSQL DDL that EF Core creates for the every-type model is identical before and after. A create with the offset `-03:00` now sends its `INSERT`; before, Npgsql refused it on the client and the repository answered `409`. Both were checked without a PostgreSQL server, the second against a minimal local protocol server.
- Not verified in this milestone, because it needs PostgreSQL: a real write and read of such a value, and the use of the primary key index for the default order. Milestone 8.28 verified both.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`170` files, `2,122` passed, `1` skipped), 15 tests of them new. `npm run smoke:dotnet` (`15/15`), `npm run smoke:persistence:dotnet` (`2/2`), and, with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`, `npm run smoke:auditing:dotnet` (`3/3`) and `npm run smoke:generated-project:dotnet` (`24/24`, 64 s) passed.
- Stryker on the two changed adapter files with mutants, `timeoutMS` 60,000: 97.90% with no timeouts (327 killed, 6 survived, 1 without coverage). The new `PageOrderRules.ts` has 100% (74 killed); the 6 survivors are on unchanged lines of the persistence producer. The whole `dotnet` shard was not run.

## Milestone 8.24 Validation

Milestone 8.24 makes the `memory` persistence of the .NET Golden Path keep an active parent for every active record under [ADR-135](../adr/ADR-135-dotnet-relationship-rules.md): the parent checks, the `404` and `409` answers in both locales, and one gate for the writes that depend on a relationship. `efcore` still checks nothing (milestone 8.25), and `GEN001` rejected relationship models until milestone 8.26, so the output below was generated through an in-memory overlay of the profile, since removed. Run context: main workspace, Windows, base commit `a0ff4a3`; date: 2026-12-22. CI passed on commit `a6226d7`: Continuous Integration (run 51170450900), .NET Golden Path (51170450932), NestJS Golden Path (51170450911) and Java Golden Paths (51170451058).

| Model | `memory`: files / tests | `efcore`: files / tests |
| --- | --- | --- |
| `examples/customer-order-service` (one relationship) | 254 / 321 | 253 / 303 |
| `dotnet-relationships-rich-model.yaml` (four) | 464 / 617 | 457 / 558 |
| `dotnet-relationships-strings-model.yaml` (one) | 254 / 296 | 253 / 278 |
| `dotnet-relationships-audited-model.yaml` (one) | 257 / 326 | 256 / 308, 4 fail |
| diamond (scratch model: order to customer twice and to region, customer to region) | 374 / 511 | not run |

- With `memory` an application gains two files (the gate and its tests) and each relationship two test files; tests: 3 per application and 13 per relationship. Every solution builds with 0 warnings. The 4 `efcore` failures are those of milestone 8.23, corrected by milestone 8.27.
- `efcore` output with relationships differs from milestone 8.23 only in `MessageCatalog.cs`.
- Output without relationships: 11 models in both options (22 variants, 4,869 files) are byte-identical to a clean build of `a0ff4a3`. No golden, example, profile, schema or Core package file changed.
- Negative controls on the generated rich project, each in a throwaway copy: without the gate 18 of 617 tests fail; with the check outside the gate, 3; with check and write in two passes, 3; with the wait inside the `try`, 8. Sixty consecutive runs of its provider suite (175 tests) had no failure.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`168` files, `2,107` passed, `1` skipped). `npm run smoke:dotnet` passed (`15/15`). `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` passed (`24/24`, 62 s).
- Stryker on the 11 new and changed adapter files with mutants, `timeoutMS` 60,000: 98.71% with no timeouts (2,365 of 2,396 killed, 29 survived, 2 without coverage; one former survivor, the default persistence option of the transformer, became observable here and was killed by a new test, rerun alone). The three survivors on new lines are equivalent: a namespace that is not read, and two `case` labels whose next arm returns the same text. The whole `dotnet` shard was not run.

## Milestone 8.23 Validation

Milestone 8.23 adds the Core and Web API contract of many-to-one relationships to the .NET Golden Path under [ADR-134](../adr/ADR-134-dotnet-relationship-naming-and-mapping.md): the foreign key as a member, its required message in both locales, and the read-only collection of the children of one parent. `dotnet-clean-architecture` declared no relationship capability until milestone 8.26, so `GEN001` rejected relationship models; the output below was generated through an in-memory overlay of the profile, since removed. No parent is checked on write before milestone 8.24. Run context: main workspace, Windows, base commit `2001edd`; date: 2026-12-22. CI passed on commit `deb4d06`: Continuous Integration (run 51149727736), .NET Golden Path (51149727946), NestJS Golden Path (51149727855) and Java Golden Paths (51149727744).

| Model | `memory`: files / tests | `efcore`: files / tests | Files without relationships |
| --- | --- | --- | --- |
| `examples/customer-order-service` (one relationship) | 250 / 305 | 253 / 303 | 243 / 246 |
| `dotnet-relationships-rich-model.yaml` (four) | 454 / 562 | 457 / 558 | 426 / 429 |
| `dotnet-relationships-strings-model.yaml` (one) | 250 / 280 | 253 / 278 | 243 / 246 |
| `dotnet-relationships-audited-model.yaml` (one) | 253 / 310 | 256 / 308, 4 fail | 246 / 249 |

- Each relationship adds seven files: four Core types, one Core test, one Web API test and one Bootstrap HTTP test. Every solution builds with 0 warnings.
- The 4 failures, all in `GetTicketPageProviderTests`, also occur at the base commit without relationships: `ReturnsThePageInInsertionOrder` and `SlicesThePageByItsIndexAndSize` (no `ORDER BY` without a sort), `KeepsTheInsertionOrderOfEqualValuesInBothDirections` and `PlacesAnAbsentValueLastInBothDirections` (SQLite cannot order by `DateTimeOffset`). Both causes are corrected by [milestone 8.27](#milestone-827-validation).
- Output without relationships: 11 models in both options (22 variants, 4,869 files) against a clean build of `2001edd`. 18 are byte-identical; the other 4 differ only in one PATCH use case test each, by the two lines that expect the audit timestamps when an optional value is cleared. That test failed before for an audited entity with an optional attribute.
- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`166` files, `2,052` passed, `1` skipped), 36 tests of them new. The golden integration tests passed unmodified; no golden, example, profile or Core package file changed. `npm run smoke:dotnet` passed (`15/15`).
- `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` passed (`24/24`, 88 s); the two relationship builds are new and take about 45 s when run alone.
- Stryker on the seven changed source files with mutants: 98.50% with no timeouts (1,712 killed, 24 survived, 2 without coverage). The two survivors in new code are the cache of `resolveEntities`, which only avoids repeated work, so they are equivalent. The whole `dotnet` shard was not run.

## Milestone 8.22 Validation

Milestone 8.22 adds the .NET relationship naming plan and its validation under [ADR-134](../adr/ADR-134-dotnet-relationship-naming-and-mapping.md). It generates nothing new: `dotnet-clean-architecture` declared no relationship capability until milestone 8.26, so `examples/customer-order-service` was rejected with `GEN001` under both persistence options. Run context: main workspace, Windows; date: 2026-12-22. CI passed on commit `2b99711`: Continuous Integration (run 51131039288), .NET Golden Path (51131039237), NestJS Golden Path (51131039195) and Java Golden Paths (51131039275).

- `npm run build`, `npm run typecheck`, `npm run lint` and `npm test` passed (`164` files, `2,016` passed, `1` skipped), 58 tests of them new. The golden integration tests passed unmodified (`10` files, `11` tests); no golden, template, manifest, profile or Core file changed.
- Dry-run counts are unchanged for the wallet, audited wallet and composite models, in the order full, `build`, `core`, `infra-persistence`, `web-api`, `bootstrap`: `153/10/72/97/108/142` (memory) and `156/10/72/99/108/145` (EF Core); audited `156/10/73/98/109/145` and `159/10/73/100/109/148`.
- The .NET and Java plans agree on JSON field, route, sub-resource qualifier, identifier type and required flag for the three relationship models of the repository and for five relationship name spellings; the columns differ (`CustomerId`, `customer_id`).
- EF Core 10.0.16 with Npgsql 10.0.0 shortens convention names to 63 characters and keeps them distinct, so no length error exists. SQLite rejects two columns that differ only in letter case, which `DOTNET023` reports first.
- Stryker on the seven new or changed source files: 98.51% with no timeouts left (1,055 killed, 14 survived, 2 without coverage), after rerunning the 97 timed-out mutants with `timeoutMS` 60,000, which exposed further survivors. The three survivors in the new files are equivalent mutants. The whole `dotnet` shard was not run.
- The native .NET smokes were not run: generated output is unchanged.

## Milestone 8.21 Validation

Milestone 8.21 is the .NET Golden Path Release 3 readiness audit. It adds no generated capability. It reconciles the Phase 8 evidence, fixes Docker CLI portability for Windows/WSL-backed execution, and makes the audited native test totals exact in the repository gate and golden integrations.

- Core gates passed locally: `npm run lint`, `npm run typecheck`, `npm run build`, `npm test` (`114` files, `1,364` passed, `1` skipped), `npm run test:coverage` (97.91% statements, 92.75% branches, 99.22% functions, 98.47% lines), schema validator drift, and `git diff --check`.
- .NET gates passed locally: `npm run smoke:dotnet` (`15/15`), `npm run smoke:persistence:dotnet` (`2/2`), `npm run smoke:auditing:dotnet` (`3/3`), `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:build:dotnet` (`5/5`), and `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet` (`22/22`). The auditing smoke now asserts native summaries of `175/175` for memory and `174/174` for EF Core.
- Fresh native validation passed without warnings for ordinary memory (`174/174`), ordinary EF Core (`173/173`), audited memory (`175/175`) and audited EF Core (`174/174`).
- The required Docker smoke passed (`2/2`): the generated image built and served `/health-check/ready` on loopback. Both generated EF Core Compose stacks, ordinary and audited, built with PostgreSQL `18-alpine` and passed readiness `200`, create `201`, read `200`, delete `204`, tombstone `200`, restore `204` and post-restore read `200`; the audited run also verified read-only `createdAt` and `updatedAt` fields.
- The Release 3 audit is committed in `ad44dff`; .NET Golden Path run `50527230451` passed for that commit, including the native and Docker gates. The subsequent safe cleanup merge `477d3c5` changed no .NET-owned paths, so path filters did not rerun the .NET workflow on that merge. Generator, Java and NestJS workflows passed on `477d3c5` (runs `50581455361`, `50581455394` and `50581455400`). The .NET output and templates were unchanged by the cleanup.
- Generated output, profiles, template packs and goldens remain unchanged by the audit; only repository-side smoke assertions, Docker invocation support and documentation changed.

## Milestone 7.7 Validation

Run context: main workspace, NestJS generated-project quality gate; date: 2026-08-10. Windows, Node.js 26.5.1, npm 11.18.0.

- `npm run typecheck`, `npm run build`, and `npm test` passed (48 files, 212 tests). The counts are unchanged from Milestone 6.51 because the new gate is excluded from the default suite.
- `npm run test:coverage` passed: Statements 92.34%, Branches 80.22%, Functions 96.58%, Lines 93.17%. Functions stood at 97.73% when last recorded at Milestone 6.36; the difference accumulated across 6.37 to 6.51, none of which recorded coverage figures, and is not attributable to this milestone, which changed no file under `packages/`.
- `npm run smoke:nestjs` passed (2 tests); the 28 golden byte comparisons are unchanged.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed (3 tests) in about 26 seconds. A cold `npm install` of the generated project resolved 325 packages in 18 seconds with no `ERESOLVE`, peer, or engine warning; `nest build` emitted `dist/main.js` in 2 seconds with no warning; the server answered its first request 817 ms after spawn on a reserved ephemeral port. `POST /wallets` returned 201 with `{"id":...,"balance":125.5}`, `GET /wallets/{id}` returned the same body with 200, `GET /wallets/{unknown}` returned 404 with `statusCode` 404, a malformed identifier returned 400, and `/swagger-ui` returned 200.
- The skip path was exercised deliberately, by pointing `npm_config_registry` at an unreachable host. Without `CODEGEN_REQUIRE_NPM_SMOKE` the suite skipped its 3 tests with the documented message and exited 0 in under 2 seconds; with `CODEGEN_REQUIRE_NPM_SMOKE=true` the same condition failed the run with the same message.
- After every run, no orphaned server process and no leftover temporary tree remained.
- NestJS dry-run counts are unchanged: full 28, `build` 4, `core` 11, `infra-persistence` 16, `web-api` 17, `bootstrap` 24. No template, profile, producer, or golden was changed by this milestone, and the Java profiles were not touched.
- Three measured behaviours of the gate's support module, each established against a failure observed on this machine: parent-npm environment filtering compares variable names case-insensitively, because Windows delivers them upper-cased to a test worker while `process.env` lookups remain case-insensitive; removal of the generated tree retries before reporting, because an installed dependency tree is briefly held open after use and failed with `EBUSY`; and the registry probe runs with retries disabled, which is what resolves the skip path in under 2 seconds rather than 30.

## Milestone 7.9 Validation

Run context: NestJS Core validation and error contract; date: 2026-08-11.

- `npm run typecheck` and `npm run build` passed.
- Focused adapter and NestJS golden smoke validation passed: 3 test files and 15 tests.
- The NestJS full-profile dry-run increased from 28 to 33 CREATE operations: core 15, infra-persistence 20, web-api 22, and bootstrap 29 when transitive dependencies are included; build remains 4.
- Generated Core validation and exception files contain no NestJS or `class-validator` imports.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed: the generated project installed, built, started, and passed create, read-by-id, not-found, request-validation, invalid-identifier Core validation with structured HTTP 400 output, and OpenAPI checks.
- `npm run test:coverage` passed after milestone 7.9: Statements 92.24%, Branches 79.86%, Functions 96.6%, Lines 93.05%.

## Milestone 7.10 Validation

Run context: NestJS generated Core test support; date: 2026-08-11.

- `npm run typecheck` and `npm run build` passed.
- Focused adapter and NestJS golden smoke validation passed: 3 test files and 15 tests.
- Fresh built-CLI dry-run produced 35 CREATE operations: build 4, core 17, infra-persistence 22, web-api 24, and bootstrap 31 when transitive dependencies are included.
- The generated package declares Jest/ts-jest scripts and configuration; generated Core specs cover invalid-input gateway short-circuiting and successful use-case delegation.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed all 3 tests, including the generated project's own `npm test` before build/runtime HTTP checks.
- `npm run test:coverage` passed after milestone 7.10: Statements 92.05%, Branches 78.91%, Functions 96.61%, Lines 92.85%.

## Milestone 7.11 Validation

Run context: NestJS HTTP response envelopes; date: 2026-08-11.

- `npm run build` passed.
- Focused adapter and NestJS golden smoke validation passed: 2 test files and 8 tests.
- Fresh built-CLI dry-run produced 38 CREATE operations: build 4, core 17, infra-persistence 22, web-api 27, and bootstrap 34 when transitive dependencies are included.
- Generated controllers return `HttpResponse<T>` values; the global interceptor applies explicit status and headers while returning the original response body.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed all 3 tests, including generated Jest, build, create/read HTTP behavior, and the `Location` header on creation.

## Milestone 7.12 Validation

Run context: NestJS pagination and filter foundation; date: 2026-08-11.

- `npm run build` passed.
- Focused adapter and NestJS golden smoke validation passed: 2 test files and 8 tests.
- Fresh built-CLI dry-run produced 51 CREATE operations: build 4, core 26, infra-persistence 32, web-api 39, and bootstrap 47 when transitive dependencies are included.
- Generated collection reads support zero-based paging, bounded sizes, page metadata, and `eq`/`ne` filters parsed at the web boundary and evaluated by the in-memory persistence adapter.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed all 3 tests, including generated build/Jest and page/filter HTTP behavior.

## Milestone 7.13 Validation

Run context: NestJS health checks; date: 2026-08-11.

- Fresh built-CLI dry-run increased to 53 CREATE operations.
- Generated `/health-check/live` and `/health-check/ready` both returned HTTP 200 with `{ "status": "UP" }` in the generated-project gate.

## Milestone 7.14 Validation

Run context: NestJS basic i18n error messages; date: 2026-08-11.

- Fresh built-CLI dry-run increased to 55 CREATE operations.
- Generated validation filters selected `Falha de validação` for `Accept-Language: pt-BR`; the default English contract remained unchanged.
- The generated project compiled and passed the localized HTTP assertion in the generated-project gate.

## Milestone 7.15 Validation

Run context: NestJS generated e2e tests; date: 2026-08-11.

- Fresh built-CLI dry-run produced 57 CREATE operations: build 5, core 26, infra-persistence 32, web-api 44, and bootstrap 52 when transitive dependencies are included.
- Generated output includes `test/jest-e2e.json`, `test/app.e2e-spec.ts`, `test:e2e`, Supertest, and its type dependency.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` passed all 3 repository gate tests, including the generated project's native `npm run test:e2e`.

## Milestone 7.8 Validation

Run context: main workspace, Golden Path NestJS 1.0 release-readiness audit; date: 2026-08-11; baseline: `343008c`. Windows, Node.js 26.5.1. This section appears after 7.15 because the audit was executed after milestones 7.9 through 7.15 shipped, so it measures the NestJS Golden Path as it stands after 7.15, not as it stood when 7.8 was first scheduled. The milestone added no capability; it measured current state, and its only repository changes are the documentation corrections listed below.

Gates run:

- `npm run typecheck` - passed, exit 0.
- `npm run build` - passed, exit 0.
- `npm test` - passed, 48 test files and 212 tests.
- `npm run test:coverage` - passed; Statements 92.05%, Branches 78.91%, Functions 96.61%, Lines 92.85%. Identical to the figures recorded at milestone 7.10; milestones 7.11 through 7.15 changed templates and goldens rather than `packages/` sources.
- `npm run smoke:nestjs` - passed, 2 tests, with all 57 golden byte comparisons current.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` - passed, 3 tests in 40.6 seconds, covering the generated project's own `npm install`, `npm run build`, `npm test`, `npm run test:e2e`, and the full HTTP assertion set.

Measured facts confirmed or corrected:

- All six NestJS dry-run counts matched the previously documented values: full 57, `build` 5, `core` 26, `infra-persistence` 32, `web-api` 44, `bootstrap` 52.
- The three golden directories hold exactly as many files as their profiles generate: 168, 6, and 57.
- The Java multi-module dry-run table in this document was stale and was corrected: full profile 164 to 168, `build` 11 to 14, `infra-database` 86 to 87, `configuration` 164 to 168, and `build`+`core` 76 to 79. The measured values match the artifact additions recorded for milestones 6.49 and 6.50; no generator change was needed.
- Determinism was verified directly for the NestJS profile: two consecutive physical generations into separate output roots produced 57 files each and `diff -r` reported no difference.
- Generated NestJS Core purity holds: no `@nestjs/*`, `class-validator`, `class-transformer`, ORM, or web-framework import appears anywhere under the generated `core/`, and generated Core imports nothing from `infra/` or `web-api/`.
- Script and file inventory is accurate as documented: 41 root scripts of which 34 are smoke scripts, 34 `*.smoke.test.ts` files plus 2 support modules, 4 integration files, and 3 workflows. Each of the 34 smoke scripts has a matching `continuous-integration.yml` step, including the two NestJS steps.

Findings recorded, not fixed by this milestone:

- The per-entity NestJS `@Module` is emitted by the `web-api` module and imports `infra-persistence` artifacts, contradicting ADR-057's assignment of dependency-injection wiring to `bootstrap` and making a standalone `--module web-api` selection non-compiling. Scheduled as milestone 7.16 rather than fixed here, because relocating a generated artifact between modules is a structural change that warrants its own ADR.
- The generated NestJS project has no `.gitignore` and no `README.md`. The Java Golden Path gained both at milestone 6.37 (ADR-058); the NestJS Golden Path has no equivalent. This is a capability addition, so it is recorded as a parity gap in the Roadmap rather than added by an audit milestone.
- At the time of this audit, the NestJS REST surface implemented create and read only. Task 9 locally verified full replacement update, partial update, and physical delete; sorting was not yet implemented at that historical point. Milestone 7.18 supersedes that gap with the current sorting contract recorded above.
- Profile version stays `0.1.0`. The Java Golden Path did not bump its profile version at its own 1.0 readiness audit (milestone 6.30), and no versioning policy ties profile version to release-readiness milestones.

Documentation corrections applied by this milestone:

- `README.md` listed only the two Java Golden Paths; `nestjs-clean-architecture` is now listed, and the NestJS Reference Architecture is now linked from both `README.md` and `docs/README.md`.
- The NestJS Reference Architecture analysis still described OpenAPI/Swagger as deferred, which milestones 7.5, 7.6, and 7.13 superseded; the deferral list now reflects what remains deferred, and the DI section records the 7.16 deviation.
- This document's script list omitted `clean`, and [Quality Gates](QUALITY-GATES.md) omitted `smoke:mutation:java-multimodule` and `smoke:testcontainers:java-multimodule` from its Java multi-module command list. Both lists are now complete.
- The Roadmap's parity-gap sentence was rewritten from a partly outdated capability list into the gap measured by this audit, and the single REST-surface table was split into separate Java and NestJS tables, since it previously described only the Java Golden Path while appearing to be profile-neutral.

## Milestone 7.16 Validation

Run context: main workspace, NestJS composition-root wiring; date: 2026-08-11.

- `npm run typecheck` and `npm run build` - passed.
- `npm test` - passed, 48 test files and 213 tests, up from 212 by the new producer test asserting that `web-api` produces neither the wiring module nor the e2e specification.
- `npm run test:coverage` - passed; Statements 92.07%, Branches 78.91%, Functions 96.62%, Lines 92.86%.
- `npm run smoke:nestjs` - passed, 2 tests, with all 57 golden byte comparisons current after the two goldens moved to `bootstrap/` and `src/app.module.ts` was regenerated.
- `CODEGEN_REQUIRE_NPM_SMOKE=true npm run smoke:generated-project:nestjs` - passed, 3 tests in 40.9 seconds. This is the load-bearing evidence for the move: `nest build` typechecks the relocated `src/modules/wallet.module.ts` against its new relative import depths, and `npm run test:e2e` runs the relocated specification, both inside a freshly generated and installed project.
- Dry-run counts after the move: full 57, `build` 5, `core` 26, `infra-persistence` 32, `bootstrap` 52, and `web-api` 42, down from 44. No artifact was added or removed; two moved between modules.
- Import resolution was measured by resolving every relative import in generated output against the files that selection actually produces. Before the change the standalone `--module web-api` selection had 2 unresolved imports (`<entity>.module.ts` reaching into `../../../infra/`, and `test/app.e2e-spec.ts` reaching into `../src/app.module`). After it, both the full profile (52 TypeScript files) and the `web-api` selection (42 files) report 0 unresolved imports.
- The two changed goldens were copied from fresh built-CLI output and their SHA-256 hashes matched the generated files.
- One cosmetic change rode along in the same template: generated `src/app.module.ts` now has a blank line between its last import and the `@Module` decorator.

## Task 9 Validation - NestJS CRUD Integration

Run context: current worktree, NestJS CRUD integration; date: 2026-08-19. This evidence
extends the Task 8 implementation and golden results. The authorized native generated-project
gate passed with generated dependencies installed and generated build/Jest/e2e/HTTP CRUD checks.

- The built CLI dry-run passed with `78` CREATE operations for the full profile and the
  following transitive selection counts: `build` 5, `core` 43, `infra-persistence` 51,
  `web-api` 61, and `bootstrap` 73.
- Physical generation from the built CLI produced 78 files. The golden smoke passed over
  all 78 expected paths, including the 21 new CRUD goldens copied from CLI output.
- `npm run typecheck` and `npm run build` passed.
- `npm test` passed with 55 files and 298 tests. `npm run test:coverage` also passed with
  55 files and 298 tests; statements 92.78%, branches 81.52%, functions 97.04%, and lines
  93.58%.
- `npm run smoke:nestjs` passed with 2 tests, including CRUD lifecycle assertions and Core
  framework-purity checks.
- The authorized command `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs`
  passed with 1 file and 3 tests, including generated dependencies installed and generated
  build/Jest/e2e/HTTP CRUD checks.
- A regression fixture with an entity containing only its identifier now renders the full
  CRUD artifact set successfully; the PATCH generated test no longer assumes a mutable
  property exists.
- Follow-up validation passed with `npm run smoke:java-multimodule` (1 test) and
  `npm run smoke:maven:java-multimodule` (1 test).

## Milestone 7.18 Validation

Run context: current worktree, NestJS collection sorting; date: 2026-08-19. This
section records implementation, golden, and coordinator-verified final-gate evidence.

- The built CLI full profile produced `85` files and `85 CREATE` operations.
- `GENERATED_PATHS` contains `85` unique entries and matches the CLI output exactly.
- Two independent generated runs had zero byte mismatches.
- NestJS golden smoke passed `3/3`.
- The focused producer test passed `11/11`.
- The generated repository test passed `4/4` after the ascending nullish-last assertion
  was added; its earlier valid red run was `1` failure and `2` passes before the
  descending nullish fix.
- Typecheck, build, and `git diff --check` passed.
- The generated repository test is included in the measured `85` artifacts, resolving
  the earlier Task 5 report inconsistency that initially stated no new artifact.
- Coordinator-verified after the UUID v4 fixture fix: `npm run typecheck` exit 0;
  `npm run build` exit 0; `npm test` passed with 55 files and 300 tests; and
  `npm run test:coverage` passed with 55 files and 300 tests at 92.78% statements,
  81.52% branches, 97.04% functions, and 93.58% lines.
- Coordinator-verified `npm run smoke:nestjs` passed with 1 file and 3 tests after
  an elevated rerun following sandbox `spawn EPERM`; the dependency-enabled
  `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs`
  passed with 1 file and 5 tests.
- Coordinator-verified `npm run smoke:java-multimodule` and
  `npm run smoke:maven:java-multimodule` each passed with 1 file and 1 test.
- Coordinator-verified `git diff --check` exited 0 with only LF/CRLF warnings.

## Milestone 7.19 Validation

Run context: current worktree, NestJS package-backed i18n and in-memory uniqueness; date:
2026-08-23. The implementation follows the stack established by the local
`nestjs-clean-architecture-example` reference: NestJS, TypeScript, `nestjs-i18n` 10.6.0,
JSON catalogs, and in-memory persistence without an ORM or database.

- The built CLI full profile produced `90` files and `90 CREATE` operations. Measured
  transitive selections are `build` 5, `core` 49, `infra-persistence` 58, `web-api` 72,
  and `bootstrap` 85. The golden directory inventory matches these module counts and
  `GENERATED_PATHS` contains 90 unique paths.
- `npm run typecheck` and `npm run build` passed with exit 0.
- `npm test` passed with 55 test files and 301 tests.
- `npm run test:coverage` passed with 92.92% statements, 82.05% branches, 97.08% functions,
  and 93.72% lines.
- `npm run smoke:nestjs` passed with 1 file and 3 tests, including all 90 golden path
  comparisons and generated Core purity checks.
- With `CODEGEN_REQUIRE_NPM_SMOKE=true`, `npm run smoke:generated-project:nestjs` passed with
  1 file and 5 tests. The generated project installed dependencies, copied the JSON catalogs
  into `dist/web-api/i18n`, compiled, passed its Jest and e2e suites, returned `Falha de
  validação` for Portuguese validation, and returned HTTP 409 with `Wallet já existe.` for a
  duplicate unique value.
- Generated `examples/nestjs-identifier-only` output passed `nest build`, 42 Jest tests, and
  3 e2e tests. Generated `examples/composite-unique-service` output passed `nest build`, 48
  Jest tests, and 3 e2e tests; a PATCH changing only `balance` returned 200 and preserved
  `externalId`, and a duplicate composite tuple returned HTTP 409 with `Product já existe.`.
- In-memory uniqueness checks reject duplicate identifiers independently of model-declared
  uniqueness, reject non-null duplicate `unique: true` attributes, skip the current record on
  update/PATCH, and skip composite groups when any candidate member is nullish.
- Two independent full-profile generations were byte-identical. Relative-import resolution
  reported zero unresolved imports for the tested `build`, `core`, `infra-persistence`,
  `web-api`, and `bootstrap` selections.
- `git diff --check` exited 0 with only LF/CRLF warnings. No commit was created.

## Maintenance Sweep Validation

Run context: branch `chore/maintenance-sweep`; date: 2026-12-13. Windows, Node.js 26.13.1, npm 12.1.0.

- Dependencies: `npm audit` went from 14 vulnerabilities (1 critical, 5 high, 8 moderate) to 3 moderate, all the `minimatch` chain inside `@stryker-mutator/core` 10.1.1, which is development-only and has no fixed release in that line. Vitest and `@vitest/coverage-v8` 5.1.2, Stryker 10.1.1, `yaml` 2.9.1, `@types/nunjucks` 3.2.7, `@types/node` 22.x (aligned with `engines` and CI), ESLint 10.17 and typescript-eslint 8.75. TypeScript stays on 5.9; TypeScript 7 was deliberately deferred.
- `npm run lint`, `npm run typecheck` and `npm run build` exited 0.
- `npm test` passed with 68 files and 413 tests, up from 61 files and 365 tests. The `unit` project selects exactly the 68 files the previous `--exclude` list selected.
- `npm run test:coverage` passed: Statements 94.6%, Branches 86.2%, Functions 96.58%, Lines 95.55%, up from 91.08%, 79.98%, 93.5% and 91.97% measured at the start of the sweep. Raising the branch threshold to 87 made the run exit 1.
- `npm run mutation` completes on Stryker 10. Mutation score was 48.31% overall (52.46% of covered code) before the new tests and 51.93% (54.09%) after them, with the run taking 3 min 48 s. It is recorded as a baseline, not a gate.
- Generation performance, `npm run bench` with 15 iterations, median ms, before and after caching compiled templates per run: java-spring-clean 214 / 221, java-spring-clean-multimodule 348 / 346, nestjs-clean-architecture 290 / 292, nestjs typeorm 292 / 292, nestjs multimodule 308 / 305. The difference is within noise. With the cache off, Nunjucks recompiled a template on every render, but per-entity recompilation is a small share of a run whose cost is dominated by process start-up and module loading. A CPU profile of one java-spring-clean-multimodule run taken with the cache enabled (about 330 ms) attributed about 94 ms to Nunjucks compilation and most of the rest to module loading, `ajv`, `yaml` and filesystem stats. Concurrent rendering was not implemented because rendering is synchronous and CPU-bound inside Nunjucks.
- Two consecutive generations were byte-identical for the NestJS multi-module and Java multi-module profiles (303 files) and, in independent QA, for nestjs-clean-architecture, java-spring-clean, nestjs-clean-architecture-multimodule and java-spring-clean-multimodule. The golden smokes in `npm test` pass unchanged.
- Independent QA ran `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:maven` and `CODEGEN_REQUIRE_MAVEN_SMOKE=true npm run smoke:maven-reactor:java-multimodule` with Maven 3.9.9; both passed. `npm test` also drives Maven through the `rest-filter` and `querydsl-filter` smokes when Maven is installed, as before the sweep. The other Docker- and Maven-dependent smokes and the three npm-registry NestJS generated-project smokes were not run. Generated output did not change.

## Hardening Package 1 Validation

Measured on branch `feat/input-output-hardening` ([ADR-112](../adr/ADR-112-input-and-output-path-hardening.md)). No generated output changes.

- Dry-run matrix, 4 profiles x 6 examples plus the NestJS TypeORM option, before and after: byte-identical listings (java-spring-clean 7; java-spring-clean-multimodule 169 or 172; nestjs-clean-architecture 128 or 131; dotnet-clean-architecture 119; the existing `java-spring-clean-multimodule` x `nestjs-identifier-only` PATCH failure is unchanged). 1015 unique generated paths and 282 template-pack output patterns pass the new portable path rule; `git status tests/golden` is clean (455 golden files).
- Coded errors added: `JAVA001` to `JAVA007`, `NESTJS001` to `NESTJS003`. `FILEPLAN002` now also reports case-only duplicates; `FILEPLAN003` and `TEMPLATE008` cover control characters, Windows-invalid characters, empty segments, trailing dot or space and device names; `PROFILE001` and `TEMPLATE001` cover unsafe ids.
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 108 Vitest files and 1305 tests passing (104 and 1070 before). `npm run test:coverage`: statements 98.24%, branches 93.05%, functions 99.88%, lines 98.79% (98.17, 92.77, 99.88 and 98.72 before; ratchet 97/90/99/98).
- Scoped mutation run over the new and changed Core and adapter files: 97.87% (352 killed, 16 timed out, 8 survived); after two added assertions the only survivors are string literals of pre-existing code in `OutputPathResolver.ts` (error `name` and `code`) and `TemplatePackResolver.ts` (messages and code of the not-found, mismatch and version errors). No survivor remains in `PortableRelativePath.ts`, `SafeResourceId.ts`, `DisplayValue.ts`, `FilePlan.ts`, `ProfileResolver.ts` or either adapter validator.
- `smoke` 7 tests (6 new: five unsafe models rejected with no output directory created, one unsafe profile id), `smoke:java-multimodule` 1, `smoke:nestjs` 3 and `smoke:dotnet` 14 passed, goldens unchanged.
- Out of scope, recorded in the ADR: entity and attribute name grammar for Java and NestJS, path length limits, `CONIN$`/`CONOUT$`.

## Hardening Package 2 Validation

Measured on branch `feat/java-unexpected-error-logging` ([ADR-113](../adr/ADR-113-java-unexpected-error-logging.md)). The generated `GlobalExceptionHandler` of `java-spring-clean-multimodule` now logs unexpected exceptions at ERROR through SLF4J; the HTTP response is unchanged.

- Dry-run counts, before and after, identical: `java-spring-clean` 7 CREATE for each of `audited-wallet-service`, `composite-unique-service` and `wallet-service`; `java-spring-clean-multimodule` 172 (`audited-wallet-service`), 169 (`composite-unique-service`) and 169 (`wallet-service`). No artifact was added.
- Templates changed: 2 (`global-exception-handler.java.njk`, `global-exception-handler-test.java.njk`). Goldens regenerated from the built CLI: 2 changed, no other golden changed; a second generation was byte-identical. `GlobalExceptionHandlerTests` goes from 3 to 4 tests (`logsUnexpectedExceptionWithoutChangingResponse`).
- `npm run lint`, `npm run typecheck` and `npm run build` exit 0. `npm test`: 108 Vitest files and 1305 tests passing (unchanged; no TypeScript was touched). `npm run test:coverage`: Statements 98.24%, Branches 93.05%, Functions 99.88%, Lines 98.79%.
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true`: `smoke:error-handling:java-multimodule`, `smoke:maven:java-multimodule`, `smoke:maven-reactor:java-multimodule`, `smoke:http:java-multimodule`, `smoke:spring-context:java-multimodule` and `smoke:java-multimodule` (golden byte-comparison) each passed (1 test file, 1 test).

## Documented facts

The following facts are documented in ADRs and target-architecture docs and are treated as current unless superseded by measured facts:

- The generated Java application follows Clean Architecture boundaries with inward dependencies.
- The generated Core remains Spring-free and JPA-free.
- REST representation belongs to `entrypoints-rest`.
- Persistence implementation belongs to `infra-database`.
- Spring wiring and cross-module composition belong to `configuration`.
- Production Swagger UI is disabled by default; local/test may enable it.
- CORS uses properties rather than hardcoded permissive origins.
- The REST error response body is `ResponseStatus`.
- The generated Java `GlobalExceptionHandler` logs unexpected exceptions at ERROR and never returns their detail ([ADR-113](../adr/ADR-113-java-unexpected-error-logging.md)).
- `CODEGEN_REQUIRE_MAVEN_SMOKE=true` turns missing Maven from a skipped smoke into a failure.
- `CODEGEN_REQUIRE_DOCKER_SMOKE=true` turns a missing Docker endpoint from a skipped smoke into a failure.
- `CODEGEN_REQUIRE_NPM_SMOKE=true` turns an unreachable npm registry from a skipped smoke into a failure.

## Limitations

- Profiles, template packs, and modules are resolved from local repository paths.
- The output root must exist before physical generation.
- There is no overwrite, skip, merge, rollback, remote registry, or plugin marketplace.
- Schema 1.1 expresses validated `many-to-one` relationships and optional explicit entity plurals; `java-spring-clean-multimodule` and `dotnet-clean-architecture` generate relationships (ADR-125, ADR-131, ADR-134, ADR-135) and every other profile and partial selection rejects them with `GEN001`; plural overrides are supported (ADR-126). The model does not yet express security, deployment, runtime health, advanced persistence options, or authorization intent.
- Partial module selections can be structural and are not guaranteed to be independently runnable unless a smoke explicitly validates that selection.
- Maven validation requires compatible Java and Maven installations and may download dependencies on first use.

## Relationships (many-to-one, Java multimodule)

Delivered by the relationship milestones M8 (Sonar cleanup), M3a to M3c, M4, M5, M6 and M7 (2026-12-21). Decisions: [ADR-125](../adr/ADR-125-relationship-model-foundation.md), [ADR-127](../adr/ADR-127-java-relationship-naming-plan.md) to [ADR-132](../adr/ADR-132-relationship-i18n-and-sub-resource.md).

**Scope**

- Among the Java profiles, only `java-spring-clean-multimodule` declares the capability `relationships.many-to-one`, for `core`, `entrypoints-rest`, `infra-database` and `configuration`. `dotnet-clean-architecture` declares it since [milestone 8.26](#milestone-826-validation). `java-spring-clean`, `nestjs-clean-architecture` and every partial selection of the Java multimodule modules reject relationship models with `GEN001` before rendering or writing (CLI tests assert nothing is written). Models without relationships generate byte-identical output: the SHA-256 manifest of 920 files (seven model/profile combinations) is identical to the pre-relationship baseline, except three audited-wallet provider test files fixed in M3c.
- Core: `Profile.capabilities`, `ProfileLoader` validation, `assertSupportedModelCapabilities` (called by `GenerationPlanner`), `UnsupportedModelCapabilityError`. No profile id appears in Core.
- adapter-java rules: association mapping, fetch plan, parent lock order, delete policy, message plan, sub-resource plan. Transformers: relationship persistence models, provider model, repository methods (`findForWrite`), provider test models (slice, integration, concurrency) and the HTTP relationship test model.
- Generated behavior: lazy unidirectional `@ManyToOne` with named foreign keys and no cascade; `@EntityGraph` reads; `@Transactional` writes with `PESSIMISTIC_WRITE` parent locks first, static table order and ascending ids, no retry; restrict delete across all inbound relationships (409); restore 409/404; sub-resource `GET <parent-collection>/{id}/<child-collection>`; relationship i18n entries only for relationship models.

**Measured**

- Unit tests: 131 files, 1633 passed, 1 skipped; coverage 98.19 percent statements, 93.59 percent branches. Stryker on the four relationship transformers 99.19 percent; on the new rules and guard 98.15 percent (M3a).
- Dry-run counts: 168 (wallet), 171 (audited wallet), 168 (composite unique) on the Java multimodule profile; 262 for a two-entity audited model without relationships; 248 for `examples/customer-order-service` (Customer -> Order).
- Golden tree `tests/golden/java-spring-clean-multimodule-relationships`: 248 files (build 14, core 112, entrypoints-rest 41, infra-database 34, configuration 47), with `java-spring-clean-multimodule-relationships.golden.integration.test.ts` (7 tests).
- Generated test totals, measured with `mvn verify` offline: Customer -> Order core 106, entrypoints-rest 40, infra-database 53, configuration 134 (`OrderHttpRelationshipTests`: 9 scenarios); chain fixture `tests/fixtures/java-relationships-chain-model.yaml` (Order -> Customer -> Region, two relationships to one target, one optional, audited) core 193, entrypoints-rest 77, infra-database 102, configuration 250 (10 scenarios). The infra-database JaCoCo gate (80 percent lines) passes.
- Smokes: Maven reactor smoke (5 models: wallet, audited wallet, customer-order, chain fixture, acronym fixture) 5/5; `smoke:http-relationship:java-multimodule` 2/2 (Surefire XML check); `smoke:testcontainers:java-multimodule` second case reads Failsafe XML of `OrderGatewayProviderIT` and `OrderGatewayProviderConcurrencyIT`; the dotnet smoke asserts `GEN001` for examples with relationships. The Testcontainers case and the PostgreSQL concurrency IT were not run locally (no Docker); they run in CI.
- Defects found and fixed on the way: audited provider tests (`OffsetDateTime` vs `LocalDateTime`, M3c); stale managed parent under the lock (fixed by `findForWrite`, found by running the race test on H2, M6).
- Known limitations (ROADMAP): self-reference and cycles; other cardinalities and Golden Paths; the FK filter is not exposed in REST; standard filter/paging/persistence configuration tests are replaced for entities with parents; no optimistic locking; standard HTTP filter tests fail for an entity with a `unique` string attribute; the standard `Api` template hard-codes `format: uuid`; entities with only optional non-identifier attributes fail the standard null-value tests; `int32`-identifier targets lack full-reactor coverage.
- CI: all four workflows (Continuous Integration, Java Golden Paths, NestJS Golden Path, .NET Golden Path) passed on `0df6044` (2026-12-21). In Java Golden Paths run 50798963807 the Testcontainers smoke ran the relationship case against PostgreSQL ("verifies the generated relationships and their concurrency against PostgreSQL", 67.6 s; the smoke requires the `OrderGatewayProviderIT` and `OrderGatewayProviderConcurrencyIT` Failsafe reports to show tests run with zero skipped, failed or errored), and the HTTP relationship smoke passed for the example and the chain fixture.
- Sonar: the analysis of `0df6044` failed the quality gate (new reliability rating 4 from three `sort()` calls without a comparator, plus six maintainability issues); `0bc0c7b` fixed all nine with byte-identical output. The analysis of `0bc0c7b` passes the quality gate with 0 open issues and 0 hotspots to review (new coverage 96.3%, new duplication 0.5%), and all four workflows passed on `0bc0c7b`.
- Mutation: the full Stryker run (workflow `mutation-testing.yml`, run 50802011595 on `513a599`) was cancelled by the 120-minute job timeout at 48% (7,503 of 13,249 mutants, 453 survived, 40 timed out), so the workflow is now sharded by layer ([ADR-133](../adr/ADR-133-sharded-generator-mutation-testing.md)); mutation follow-ups are tracked as separate technical debt. Scoped Stryker runs on the new relationship rules and transformers scored 93-100% during development.

## Generator limitations fixed (Java multimodule, 2026-12-21)

Four limitations recorded after the relationship work, plus one found while fixing them, are closed for `java-spring-clean-multimodule`. Each was reproduced first with a scratch model and `mvn -o verify -DskipITs`.

- L1, fixtures on unique attributes: `rules/JavaFilterFixtureVariationRule.ts` decides which attributes vary per row in `<Entity>HttpFilterTests`, `<Entity>QuerydslFilterPersistenceTests` and `<Entity>QuerydslFilterPagingPersistenceTests` (the driver, every `unique` attribute, and the first member of a composite group that has no varying member). Before, only the driver varied, so a unique non-driver attribute or a composite group outside the driver failed with constraint violations (18, 6 and 6 errors for one model). Entities that do not hit the case generate the same text.
- L2, OpenAPI identifier schema: `rules/JavaOpenApiIdentifierSchemaRule.ts` (see ADR-064) feeds the Api, the relationship sub-resource controller and the OpenAPI smoke test model. An `int32` identifier is documented as `integer`/`int32`; the smoke test used to fail 4 of 12 for it.
- L3, all-optional entities: `hasRequiredValueScenario` in the HTTP create and update test models; the null-value and missing-value scenarios target the first required attribute and are omitted when none is required.
- L4, `int32` relationship target: no generator change of its own; it failed only through L2. `tests/fixtures/java-generator-limits-model.yaml` (Store -> Region with an `int32` id) now proves it in the full reactor.
- L5, identifier not named `id`: the patch interactor (`command.id()`), the controller route variables (`{id}`), the delete and restore interactor tests (violation field name) and the deleted-query persistence test (`getId`) hard-coded `id`; they now read model fields (`commandIdentifierAccessorName`, `identifierPathVariable`, `identifierParameterName`, `tombstoneIdentifierAccessorName`). A `slug` string identifier (`Tag`) in the new fixture compiles and passes.

Measured:

- The fixture has six entities (Account, Item, Note, Tag, Region, Store) and plans 612 files. `mvn -o verify -DskipITs` passes for it and for the scratch repro models (unique non-driver, composite outside the driver, all-optional, `int32` identifier, `int32` relationship target, `slug` identifier).
- Maven reactor smoke: 6 models, 6 passed with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`.
- Unit tests: 139 files, 1739 passed, 1 skipped; coverage 98.68 percent statements, 94.74 percent branches.
- SHA-256 manifest of the 920 files of the seven model/profile combinations is identical to the baseline taken before the change. Dry-run counts are unchanged (168 / 171 / 168 and 248 for customer-order). The only golden change is `CustomerOrdersController.java` of the relationships tree (one line: the uuid parent now documents `format = "uuid"`), regenerated from the CLI.
- Stryker on the two new rules and the five changed transformers: 94.43 percent overall (862 mutants); per file 93.33 (variation rule), 100 (schema rule), 97.14, 95.24, 90.74, 95.93 and 95.57. The survivors are string literals of error messages and pre-existing switch labels.
- .NET probe (`dotnet test`, unique non-driver, all-optional and `int32` identifier entities): 397 passed. NestJS: UNVERIFIED (needs `npm install` of the generated project).
- Follow-up (same day): the generated README now lists each entity's real identifier route (`resource.identifierPathVariable`, for example `/tags/{slug}`), and `<Entity>HttpRelationshipTests` read the child identifier from `childIdentifierJsonName` (`path("code")` instead of `path("id")`). The fixture gained `Shelf` (identifier `code`, required relationship to `Store`): seven entities, 692 planned files, `mvn -o verify -DskipITs` green. Reactor smoke 6 of 6; unit tests 139 files, 1741 passed, 1 skipped (98.68 percent statements, 94.74 branches); SHA-256 manifest of the 920 files unchanged and no golden changed; scoped Stryker 98.26 percent (relationship HTTP test model 98.18, README resources logic 100).
- Follow-up (same day): a parent whose identifier is not named `id` as a relationship target. `Shelf` gained an optional relationship to `Tag` (identifier `slug` string). No generator change was needed: the generated lock query is `select e from TagEntity e where e.slug = :slug`, the delete guard `existsActiveByTagId` queries `child.tag.slug`, and `TagGatewayProvider.deleteById` locks the tag and answers 409 while active shelves exist. The fixture now plans 697 files (692 before); `mvn -o verify -DskipITs` passed with 1,139 generated tests and 0 failures (core 310, entrypoints-rest 117, infra-database 150, configuration 562, `ShelfHttpRelationshipTests` 11).
