# Quality Gates

This document centralizes validation commands and policies. It describes available gates; it does not claim that a command passed unless a task report explicitly says it was run.

## Core repository gates

| Gate | Command | Purpose |
| --- | --- | --- |
| TypeScript typecheck | `npm run typecheck` | Validate TypeScript project references. |
| Architecture lint | `npm run lint` | Enforce the package dependency direction ([ADR-096](../adr/ADR-096-architecture-lint-gate.md)). |
| Build | `npm run build` | Compile all TypeScript project references, then precompile every pack template into `packages/template-engine-nunjucks/dist/precompiled` ([ADR-098](../adr/ADR-098-startup-performance.md)); the `.njk` files stay the source of truth and an edited template is recompiled from source. |
| Schema validator drift | `npm run generate:schema-validator && git diff --exit-code -- packages/core/src/schema` | Regenerate the standalone model schema validator; it must match the committed file. `ModelSchemaValidator.drift.test.ts` enforces the same in `npm test`. |
| Default tests | `npm test` | Run the Vitest `unit` project. The 32 toolchain smokes (Maven, Docker, npm registry, .NET SDK) form the `toolchain` project declared in `vitest.config.ts` and run only through their own `smoke:*` scripts. |
| Coverage | `npm run test:coverage` | Run the `unit` project with V8 coverage. Fails below the ratchet thresholds in `vitest.config.ts` (statements 97, branches 90, functions 99, lines 98); raise them when coverage improves, never lower them to make a change pass. |
| Generation benchmark | `npm run bench` | Informational, not a gate: median wall-clock of `generate --dry-run` per main profile. Requires `npm run build`. Cases: `validate`, `--help` and four `generate --dry-run` profiles. |
| Mutation testing | `npm run mutation` | Stryker over `packages/*/src`. Fails (non-zero exit) below the break threshold in `stryker.config.json` (`high` 95, `low` 90, `break` 85). Roughly 24 minutes, so it runs in the weekly `mutation-testing.yml` workflow, not in the per-push gates. See [Mutation testing](#mutation-testing). |
| Whitespace diff check | `git diff --check` | Detect trailing whitespace and whitespace errors in the diff. |

`npm run lint` is an architecture gate, not a style gate ([ADR-096](../adr/ADR-096-architecture-lint-gate.md)): it enforces the package dependency direction with `no-restricted-imports` over `packages/*/src`, and carries no stylistic or type-aware rules. There is still no declared Prettier, style lint, or end-to-end script. Do not invent those gates.

## Mutation testing

`npm run mutation` runs Stryker (`stryker.config.json`) against `packages/*/src/**/*.ts` and needs no prior `npm run build`.

- Threshold: `thresholds` is `{ high: 95, low: 90, break: 85 }`. A final score below `break` makes the run exit non-zero, and the weekly `.github/workflows/mutation-testing.yml` fails with it. Stryker counts timed-out mutants as detected, and timeouts vary with machine load (507 of 7256 at the last measurement), so `break` is set from the score with timeouts counted as undetected (6243 killed of 7256, 86.04%), rounded down, minus one point. Timed-out mutants flipping to survivors between runs therefore cannot fail the gate on their own. After the first green CI run, raise `break` to that run's score with timeouts counted as undetected, rounded down, minus one. Raise `break` when that score improves; never lower it to make a change pass.
- Separate Vitest config: Stryker uses `vitest.stryker.config.ts`, not the root `vitest.config.ts`. Workspace packages import each other as `@corporate-code-generator/*`, which Node resolves to `dist/`; a mutant in `src/` would never be seen by a test that loads `dist/`. The Stryker config aliases those imports to each package's `src/index.ts`, so mutants are exercised and no build is needed (the weekly workflow runs `npm ci --ignore-scripts` only). Under it the Nunjucks engine uses its source-compile fallback because no precompiled templates exist. Normal `npm test` keeps using the built packages.
- Test selection: `packages/*/tests/**/*.test.ts` and `tests/integration/**/*.test.ts`. Smoke suites are excluded: they spawn the built CLI or an external toolchain, so they cannot observe a mutated source.
- Golden integration tests: `tests/integration/golden/*.golden.integration.test.ts` generate each of the five golden trees in-process through `GenerateCommand` (a capturing writer, no filesystem writes) and compare every file in the tree with the planned content, one test per golden module directory plus a check that no golden file is unmatched. They also run in `npm test`. This is what exercises the producers and templates under mutation, which unit tests alone barely reach.
- `disableTypeChecks` is limited to `packages/*/src/**/*.ts`. Stryker's default would also prepend `// @ts-nocheck` to the `.ts` files inside `tests/golden`, corrupting the goldens in the sandbox.
- Exclusion policy: the generated `packages/core/src/schema/**/*.validator.ts` is excluded from `mutate` because it is machine output guarded by the drift test. No mutator is excluded globally and `ignoreStatic` is not used. An inline `// Stryker disable next-line <Mutator>: <reason>` is allowed only for a proven equivalent mutant, with the reason; there are currently none.

## Smoke command families

General smoke commands:

```bash
npm run smoke
npm run smoke:maven
```

Java multi-module smoke commands declared in `package.json` include:

```bash
npm run smoke:java-multimodule
npm run smoke:maven:java-multimodule
npm run smoke:archunit:java-multimodule
npm run smoke:mutation:java-multimodule
npm run smoke:testcontainers:java-multimodule
npm run smoke:validation:java-multimodule
npm run smoke:paging:java-multimodule
npm run smoke:paging-runtime:java-multimodule
npm run smoke:querydsl-filter-paging-runtime:java-multimodule
npm run smoke:filter:java-multimodule
npm run smoke:rest-filter:java-multimodule
npm run smoke:jpa-paging:java-multimodule
npm run smoke:querydsl:java-multimodule
npm run smoke:querydsl-filter:java-multimodule
npm run smoke:querydsl-filter-runtime:java-multimodule
npm run smoke:error-handling:java-multimodule
npm run smoke:cors:java-multimodule
npm run smoke:openapi:java-multimodule
npm run smoke:spring-context:java-multimodule
npm run smoke:http:java-multimodule
npm run smoke:http-persistence-read:java-multimodule
npm run smoke:http-filter:java-multimodule
npm run smoke:find-by-id:java-multimodule
npm run smoke:create-runtime:java-multimodule
npm run smoke:http-create:java-multimodule
npm run smoke:http-update:java-multimodule
npm run smoke:update-runtime:java-multimodule
npm run smoke:delete-runtime:java-multimodule
npm run smoke:http-delete:java-multimodule
npm run smoke:maven-reactor:java-multimodule
```

## Maven policy

Maven-based smokes require a compatible JDK and Maven installation. By default, Maven-dependent smoke tests may skip when Maven is unavailable. To require Maven and turn absence into a failure, set:

```bash
CODEGEN_REQUIRE_MAVEN_SMOKE=true
```

CI uses this environment variable for Maven smoke steps. Local development can use it when validating release readiness or Maven-sensitive changes.

The generated Testcontainers verification additionally requires a reachable Docker endpoint. It follows the same policy under its own variable:

```bash
CODEGEN_REQUIRE_DOCKER_SMOKE=true
```

## .NET SDK and NuGet policy

The .NET build smoke requires a .NET 10 SDK that satisfies the `global.json` the generator emits (the pin is recorded in [Current State](CURRENT-STATE.md)). It asks the SDK what it would use in the generated output directory with `dotnet --version`, so the answer honours the generated pin, and the SDK version it resolved is logged on every run. By default the smoke skips, with a warning, when `dotnet` is not on `PATH`, when no installed SDK is in the pinned band, or when the NuGet feed cannot be reached. To require it and turn absence into a failure, set:

```bash
CODEGEN_REQUIRE_DOTNET_SMOKE=true
```

CI uses this environment variable for the .NET build smoke step and installs the SDK with `actions/setup-dotnet` from the golden `global.json` ([ADR-102](../adr/ADR-102-dotnet-solution-skeleton.md)). Any other failure of `dotnet --version` is reported as a broken toolchain, never as a skip. The child processes run with `DOTNET_CLI_TELEMETRY_OPTOUT=1`, `DOTNET_CLI_UI_LANGUAGE=en`, `DOTNET_NOLOGO=1`, `MSBUILDDISABLENODEREUSE=1`, `TESTINGPLATFORM_TELEMETRY_OPTOUT=1` and `--disable-build-servers`, so no build node survives the run.

The generated solution restores `xunit.v3` and `Microsoft.AspNetCore.TestHost` from nuget.org (the latter with `web-api`, [ADR-105](../adr/ADR-105-dotnet-web-api-entrypoint-and-error-contract.md)), so the smoke needs the feed or a warm package cache ([ADR-103](../adr/ADR-103-dotnet-core-use-cases-and-unit-tests.md)). The smoke decides what a failed `dotnet restore` means:

* The feed is **unavailable** when restore exits non-zero and every `error <CODE>` it printed is `NU1301`. Without the flag the smoke skips with a warning; with the flag it fails.
* Any other restore failure always fails.
* `NU1900` (the vulnerability check could not reach the feed) is tolerated. Any other coded diagnostic matching `(warning|error) <LETTERS><DIGITS>` in restore, build or test output fails the smoke, including the vulnerability advisories `NU1901` to `NU1904`, which can therefore turn CI red deliberately. A diagnostic without a code, such as "Unable to find a project to restore!" for the `[build]`-only solution, is tolerated.
* Tests run with `dotnet test --solution <sln> --no-build --no-ansi --minimum-expected-tests <N>`; the summary must show `total: N`, `failed: 0` and `succeeded: N`.

## npm registry policy

`npm` is always present in this repository, so the NestJS generated-project gate cannot gate on tool presence. It gates instead on whether the configured registry can serve packages from the generated project directory, probed with `npm view @nestjs/core version`. By default the gate skips when the registry is unreachable. To require it and turn unreachability into a failure, set:

```bash
CODEGEN_REQUIRE_NPM_SMOKE=true
```

CI uses this environment variable for the NestJS generated-project smoke step.

The full generated Java reactor gate is:

```bash
npm run smoke:maven-reactor:java-multimodule
```

It generates the multi-module Golden Path and runs an unfiltered Maven test command against the generated reactor.

## NestJS Golden Path smokes

```bash
npm run smoke:nestjs
npm run smoke:boundaries:nestjs
npm run smoke:container:nestjs
npm run smoke:persistence:nestjs
npm run smoke:auditing:nestjs
npm run smoke:generated-project:nestjs
npm run smoke:generated-project-typeorm:nestjs
```

`smoke:nestjs` requires no external toolchain and is included in the default `npm test` run. It generates the profile through the built CLI, compares every generated artifact against `tests/golden/nestjs-clean-architecture/`, and asserts that the generated Core module contains no framework imports.

`smoke:boundaries:nestjs` is the module boundary gate ([ADR-086](../adr/ADR-086-nestjs-module-boundary-validation.md)). It requires no external toolchain and is included in the default `npm test` run. For every module the profile declares it generates that selection alone and resolves every relative import in the produced TypeScript against the files that selection actually produces, which is the check that would have caught the ADR-081 defect; it also asserts the full profile's inward dependency direction, and asserts its own module list equals the one the profile declares so a new module cannot silently skip the gate. Since milestone 7.26 every case runs under both values of the `persistence` option, because that option swaps artifacts inside `infra-persistence` and adds imports to `bootstrap`; checking only the default would leave the variant's boundaries enforced by nothing.

`smoke:container:nestjs` is the packaging and CI gate ([ADR-090](../adr/ADR-090-nestjs-container-packaging.md), [ADR-091](../adr/ADR-091-nestjs-generated-continuous-integration.md)). It requires no container runtime and is included in the default `npm test` run. It does **not** build the image; it asserts that the generated packaging describes the application the generator emitted: the port agrees across `EXPOSE`, the healthcheck URL, the Compose mapping and the CI workflow with the `PORT` in `.env.production`; the healthcheck path is a route the generated health controller declares; `.dockerignore` keeps `.env.production` while ignoring `.env`; every `COPY --from=build` names a generated path or a listed build product; the runtime stage runs as a user that is neither `root` nor `0`; the generated workflow parses as YAML; every workflow `uses:` is pinned by 40-character commit SHA with its tag in a trailing comment; every npm script the workflow runs is declared by the generated `package.json`; and the workflow builds, runs and logs the container. Building and running the image locally remains unverified for want of a container runtime; the generated workflow's container steps are where that happens, and that workflow has itself never executed because it is generated into consumer repositories rather than this one. Since milestone 7.26 it additionally covers the TypeORM variant, whose packaging has to start a database as well as an application: that the Compose file declares a PostgreSQL service with a healthcheck and that the application waits on `service_healthy` rather than `service_started`; that the credentials the application service is given are the ones the database service was created with, which are restated in two places and which nothing else makes agree; and that the workflow verifies through `docker compose` rather than a lone `docker run` that would have no database to reach.

`smoke:persistence:nestjs` is the persistence-option gate ([ADR-092](../adr/ADR-092-nestjs-orm-persistence-foundation.md)). It requires no external toolchain and is included in the default `npm test` run. Goldens for the TypeORM variant are stored as the *difference* from the default generation rather than as a second full tree, and this gate is what makes that safe: it asserts that the files the option adds and the files it changes are exactly the declared sets, so a template that quietly began branching on the option fails here rather than drifting unreviewed. It states separately that the mapper and all five gateway providers are byte-identical between the options, which is ADR-057's boundary claim rather than a bookkeeping detail; that the generated Core mentions no ORM; that the variant renders for an identifier-only entity; and that an undeclared option or value is rejected with the allowed values named.

`smoke:auditing:nestjs` is the auditing gate ([ADR-094](../adr/ADR-094-nestjs-auditing.md)). It requires no external toolchain and is included in the default `npm test` run. `audited: true` is a per-entity opt-in, so the property it protects is not only that auditing works but that it costs nothing when absent: `examples/nestjs-audited-wallet-service` is identical to `examples/nestjs-wallet-service` apart from the flag, the golden is stored as the difference between the two generations, and this gate asserts the difference is exactly three added files and fifteen changed ones. It also asserts that no request model mentions either timestamp, since both are server-generated; that the clock is a framework-free Core port injected into the use cases rather than a direct `new Date()`; that creation takes exactly one clock reading while update and patch supply none; that the update provider is the one place a creation timestamp is preserved; and that the TypeORM entity uses plain columns rather than the ORM's own date columns.

`smoke:generated-project:nestjs` is the generated-project execution gate ([ADR-073](../adr/ADR-073-nestjs-generated-project-quality-gate.md), [ADR-075](../adr/ADR-075-nestjs-generated-core-test-support.md), [ADR-076](../adr/ADR-076-nestjs-http-response-envelopes.md), [ADR-077](../adr/ADR-077-nestjs-pagination-and-filter-foundation.md), [ADR-078](../adr/ADR-078-nestjs-health-checks.md), [ADR-079](../adr/ADR-079-nestjs-basic-i18n-error-messages.md), [ADR-080](../adr/ADR-080-nestjs-generated-e2e-tests.md), [ADR-082](../adr/ADR-082-nestjs-crud-integration.md), [ADR-083](../adr/ADR-083-nestjs-sorting.md), [ADR-084](../adr/ADR-084-nestjs-package-i18n-and-in-memory-uniqueness.md)). It generates the profile into a temporary directory, runs `npm install`, runs the generated project's own `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e`, starts `node dist/main.js` on a reserved ephemeral port, and asserts the full CRUD lifecycle: create, collection/by-id reads, full replacement PUT, presence-based PATCH including empty-patch validation, physical DELETE with an empty 204 response, and repeated read/delete 404 behavior. It also asserts pagination/filtering, collection sorting in ascending and descending order, repeated sort precedence, filter-plus-sort-plus-pagination composition, invalid/malformed/whitespace/unknown sort values through the structured HTTP 400 contract, health checks, package-backed localized validation, Portuguese uniqueness conflict with HTTP 409, request-validation, and OpenAPI behavior before shutting the server down and removing the tree. It also asserts that the generated ESLint layer rule is not vacuous, by prepending a `core` to `infra` import to a generated model and requiring the lint to fail with the boundary message before restoring the file. It also asserts the soft-delete contract end to end: that a deleted record is retained rather than removed, that it is reachable through `GET /{entities}/deleted` and `GET /{entities}/deleted/{id}` with its deletion timestamp, that its unique value is released while it is deleted and restoring is then refused with 409, that restoring after the value is freed answers 204, and that restoring an active record is 409 while restoring an unknown identifier is 404. It also asserts the CORS preflight the selected environment file declares, which is the only gate that catches a CORS policy that is present in configuration but absent from the response headers. It asserts language negotiation by quality weight (`de;q=1.0, pt;q=0.1` answering in Portuguese), which is the case that distinguishes the generated negotiation policy from a resolver that forwards the client's top tag. It requires npm registry access, is excluded from `npm test` and `npm run test:coverage`, and runs as its own CI step.

`smoke:generated-project-typeorm:nestjs` is the same gate for the TypeORM option ([ADR-092](../adr/ADR-092-nestjs-orm-persistence-foundation.md)). It generates with `--option persistence=typeorm`, installs, lints, builds, and runs the generated project's own unit and end-to-end suites — which is where the generated repository suite drives TypeORM against SQLite rather than against a mock — then starts the compiled server with `NODE_ENV=test` and asserts the CRUD lifecycle, sorting in both directions including by the identifier the repository appends as a tiebreaker, filter-plus-sort-plus-pagination composition, pages that do not repeat a row, and a rejected injection-shaped filter field. It runs the same model as the in-memory gate, so the two are directly comparable, and carries the same soft-delete assertions — which is how the claim that the persistence option does not change the REST contract is checked against behavior rather than against file lists. It also asserts that `sql.js` is a development dependency and that `better-sqlite3` is absent, because a native driver would need an install script npm no longer runs unattended and `npm install && npm test` would fail on a machine with no toolchain. **PostgreSQL is the configured runtime and nothing in this gate connects to one**; the entity and repository are written to the subset both engines accept precisely because this gate cannot see where they differ. It requires npm registry access, is excluded from `npm test` and `npm run test:coverage`, and runs as its own CI step.

For milestone 7.17, the authorized command `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 3 tests, including generated dependencies installed and generated build/Jest/e2e/HTTP CRUD checks.

For milestone 7.18, coordinator-verified final evidence after the UUID v4 fixture fix
is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with
55 files and 300 tests; `npm run test:coverage` passed with 55 files and 300 tests at
92.78% statements, 81.52% branches, 97.04% functions, and 93.58% lines;
`npm run smoke:nestjs` passed with 1 file and 3 tests after an elevated rerun following
sandbox `spawn EPERM`; `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run
smoke:generated-project:nestjs` passed with 1 file and 5 tests; and the Java and Maven
smokes each passed with 1 file and 1 test. `git diff --check` exited 0 with only
LF/CRLF warnings. These are final-gate results, not pending claims.

For milestone 7.19, final evidence is complete: `npm run typecheck` and `npm run build`
exited 0; `npm test` passed with 55 files and 301 tests; `npm run test:coverage` passed
with 92.92% statements, 82.05% branches, 97.08% functions, and 93.72% lines;
`npm run smoke:nestjs` passed with 1 file and 3 tests over 90 generated paths;
and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs`
passed with 1 file and 5 tests, including generated package installation, JSON catalog
asset copying, localized Portuguese validation, HTTP 409 uniqueness conflict, generated
Jest/e2e, and CRUD/sorting behavior. Identifier-only and composite-unique generated
projects passed their native build, Jest, and e2e checks. Two full-profile generations
were byte-identical, and `git diff --check` exited 0 with only LF/CRLF warnings.

For milestones 7.20 and 7.21, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 56 files and 308 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 93 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 7 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 6 tests, including the generated `npm run lint` and the deliberate boundary-violation rejection. Two full-profile generations were byte-identical, the identifier-only example emitted the same 93 CREATE operations, and `git diff --check` exited 0 with only LF/CRLF warnings. The boundary gate was additionally proven non-vacuous by reassigning `bootstrap-entity-module` to `web-api`, which reintroduced the ADR-081 defect and failed two cases; the manifest was restored afterwards.

For milestone 7.22, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 56 files and 308 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 99 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 7 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 7 tests, including the generated `validateEnvironment` unit tests and a CORS preflight assertion. Two full-profile generations were byte-identical, the identifier-only example emitted the same 99 CREATE operations, and `git diff --check` exited 0 with only LF/CRLF warnings. Two defects were found by the preflight assertion alone and fixed before sign-off: `ConfigService.get` returning structured values JSON-stringified, and `origin: ['*']` being compared literally by the `cors` package.

For milestone 7.23, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 56 files and 308 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 102 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 7 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 8 tests, including the generated project's own 18 negotiation unit assertions, its three end-to-end locale cases, and the weight-over-order assertion over HTTP. Two full-profile generations were byte-identical, the identifier-only example emitted the same 102 CREATE operations, and `git diff --check` exited 0 with only LF/CRLF warnings.

For milestone 7.24, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 57 files and 314 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 105 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 7 tests; `npm run smoke:container:nestjs` passed with 1 file and 6 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 8 tests. Two full-profile generations were byte-identical, the identifier-only example emitted the same 105 CREATE operations, and `git diff --check` exited 0 with only LF/CRLF warnings. The container gate was proven non-vacuous by drifting the exposed port and the health path in the template, which failed exactly the two relevant cases. **The container image was not built: no container runtime was available on the build machine.**

For milestone 7.25, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 57 files and 318 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 106 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 7 tests; `npm run smoke:container:nestjs` passed with 1 file and 10 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 8 tests. Two full-profile generations were byte-identical, the identifier-only example emitted the same 106 CREATE operations, and `git diff --check` exited 0 with only LF/CRLF warnings. The new CI assertions were proven non-vacuous by pointing a workflow step at an undeclared npm script and unpinning `actions/setup-node` to a tag, which failed exactly the two relevant cases. The port/health-path refactor was verified behavior-preserving by the regenerated `Dockerfile` and Compose file being byte-identical to their existing goldens.

For milestone 7.26, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 59 files and 348 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 106 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 13 tests, covering both persistence options; `npm run smoke:container:nestjs` passed with 1 file and 14 tests; `npm run smoke:persistence:nestjs` passed with 1 file and 8 tests; `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 8 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project-typeorm:nestjs` passed with 1 file and 4 tests, in which the generated TypeORM project's own 78 unit tests and 4 end-to-end tests passed and the compiled server served the full CRUD, paging, sorting and filtering contract over HTTP against SQLite. Two generations were byte-identical under both options, the identifier-only example emitted the same counts as the wallet example under both, and `git diff --check` exited 0 with only LF/CRLF warnings. The default variant's goldens came out byte-identical to the ones 7.25 approved, which is what shows the option mechanism did not disturb the existing profile.

The new gates were proven non-vacuous by making the mapper template branch on the option, which failed exactly the two cases asserting the option does not reach it, and by breaking the Compose credentials and the `depends_on` condition, which failed exactly the two cases asserting those agree. The generated repository suite caught a real defect during the milestone: appending the identifier as a sort tiebreaker *replaced* a caller's own sort direction on that column, because TypeORM keys `ORDER BY` clauses by expression.

**PostgreSQL was never connected to.** No container runtime and no database server were available on the build machine, so every TypeORM assertion above ran against the in-process SQLite engine. The generated CI workflow's Compose steps are where that verification would first happen, and that workflow has still never executed.

While updating the Java multi-module golden smoke's surroundings, that suite was given an explicit 60-second timeout like every other smoke suite here. It had been relying on Vitest's 5-second default while spawning the CLI and comparing 130 files, and began failing once the suite grew enough to contend for the machine; the default was never sized for that work.

For milestone 7.27, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 59 files and 348 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 127 generated paths; `npm run smoke:boundaries:nestjs` passed with 1 file and 13 tests across both persistence options; `npm run smoke:container:nestjs` passed with 1 file and 14 tests; `npm run smoke:persistence:nestjs` passed with 1 file and 8 tests; `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 9 tests; and `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project-typeorm:nestjs` passed with 1 file and 5 tests. Both generated projects were installed, linted, built and run: the in-memory one passes 84 generated unit tests and 5 end-to-end tests, the TypeORM one 87 and 5. Two generations were byte-identical under both options, the identifier-only example emitted the same counts as the wallet example under both, and `git diff --check` exited 0 with only LF/CRLF warnings.

The soft-delete assertions were proven non-vacuous twice, both by injecting the defect into a scratch copy of the generated project rather than into the templates. Inverting the controller's route order so `/deleted` fell after `/:id` failed exactly the soft-delete end-to-end case, which is the defect the declaration-order comment warns about. Replacing the in-memory soft delete with a physical `splice` failed exactly three repository cases and the same end-to-end case, and nothing else — a gate that could not tell retention from removal would be worthless for this milestone.

For milestone 7.28, final evidence is complete: `npm run typecheck` and `npm run build` exited 0; `npm test` passed with 60 files and 357 tests; `npm run smoke:nestjs` passed with 1 file and 3 tests over 127 generated paths; `npm run smoke:boundaries:nestjs` 13 tests; `npm run smoke:container:nestjs` 14 tests; `npm run smoke:persistence:nestjs` 8 tests; `npm run smoke:auditing:nestjs` 7 tests; `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` 9 tests; and its TypeORM counterpart 5 tests. All four combinations of model and persistence option generated byte-identically across two runs, and the identifier-only example was unchanged at 127 and 129. Both audited projects were installed, linted, built and run, passing 83 unit plus 5 end-to-end tests in memory and 91 plus 5 under TypeORM.

The auditing assertions were proven non-vacuous by deleting the single line in `Update{Entity}Provider` that preserves the creation timestamp, in a scratch copy of the generated project; that failed exactly the CRUD end-to-end case and nothing else. The same approach found a real defect rather than merely confirming one: running the audited end-to-end suite against the TypeORM option surfaced a 7.27 bug in which creating over a tombstoned identifier answered 201 while the row stayed invisible, which is fixed in this milestone.

Milestone 7.29 (the NestJS multi-module variant) was later removed ([ADR-099](../adr/ADR-099-remove-nestjs-multimodule-variant.md)); its gates and evidence were retired with it.

## .NET Golden Path smokes

```bash
npm run smoke:dotnet
npm run smoke:container:dotnet
npm run smoke:build:dotnet
npm run smoke:generated-project:dotnet
```

`smoke:dotnet` requires no external toolchain and is included in the default `npm test` run. It validates the model, checks the dry-run listing, generates the profile through the built CLI and compares every file with `tests/golden/dotnet-clean-architecture/`, selects `build`, `core`, `infra-persistence`, `web-api` and `bootstrap` alone, asserts that the generated Core has no `PackageReference`, `ProjectReference`, `FrameworkReference` or `Microsoft.` reference and imports only its own namespaces, that `UnitTest.Core.csproj` references exactly `xunit.v3` and `Core`, that the generated `Infra.Persistence` references only `Core` (no package or framework reference, only `System.Collections.Concurrent` and its own and Core's namespaces imported) and `IntegrationTest.Infra.Persistence.csproj` references exactly `xunit.v3` and `Infra.Persistence`, that the generated `EntryPoint.WebApi` references only the `Microsoft.AspNetCore.App` framework and `Core` (no package reference, imports only `System`, `Microsoft.AspNetCore`, `Microsoft.Extensions.Logging` and its own and Core's namespaces, and no mention of `Infra`) and `IntegrationTest.EntryPoint.WebApi.csproj` references exactly `Microsoft.AspNetCore.TestHost`, `xunit.v3` and `EntryPoint.WebApi`, that no project pins a `Version=`, generates twice and compares the bytes, generates every `examples/*/model.yaml`, checks that a model without a namespace fails with `DOTNET001`, and asserts that its module list equals the one the profile declares.

`smoke:container:dotnet` requires no Docker runtime for its structural test and runs in the default `npm test` unit project. It generates the full profile and `build`, `build+core` and `build+bootstrap` partial selections, requires 126, 10, 63 and 126 files respectively, checks the three packaging artifacts and the generated CI workflow, validates every production `.csproj` copy, the real Bootstrap assembly, port/health route/non-root/Compose contracts, explicit NuGet Audit properties, SHA-pinned actions and descriptor-preserving `.dockerignore`, and compares two full generations byte-for-byte. It intentionally proves that partial packaging artifacts are emitted without claiming that partial selections are containerizable. With `CODEGEN_REQUIRE_DOCKER_SMOKE=true` it additionally builds the generated image, starts it on loopback, polls readiness and cleans it up; the repository's .NET workflow sets this flag. Local image verification remains unavailable when `docker info` fails with WSL `E_ACCESSDENIED`.

The generated `.NET` workflow is `.github/workflows/dotnet-ci.yml`. It is emitted only for selections containing `build` and `bootstrap`, pins `actions/checkout` and `actions/setup-dotnet` by full commit SHA, installs the SDK from `global.json`, runs `dotnet restore`, `dotnet build` and Microsoft Testing Platform tests with `AuditPipeline=true`, then builds and probes the image. `Directory.Build.props` audits all transitive packages at level `low`; in the pipeline, `NU1900`, `NU1903`, `NU1904` and `NU1905` are errors while low and moderate advisories remain warnings. The Dockerfile restore uses the same property. Base image tags remain the ADR-118 limitation; they are not digest-pinned here.

`smoke:build:dotnet` is a `toolchain` smoke. For every module selection that includes `build` (the build module alone, then `build` with each non-empty subset of the project-owning modules, each closed over its required modules: `[build]`, `[build, core]`, `[build, core, infra-persistence]`, `[build, core, web-api]`, `[build, core, infra-persistence, web-api]`) it runs `dotnet restore`, `dotnet build --no-restore` and, for selections that include `core`, `dotnet test --solution --no-build --minimum-expected-tests`, requires exit 0 and no coded diagnostic (except `NU1900`), requires `dotnet sln list` to equal the generated `*.csproj` files, requires the Core and UnitTest.Core assemblies (and, with `infra-persistence`, the Infra.Persistence and IntegrationTest.Infra.Persistence assemblies, and with `web-api` the EntryPoint.WebApi and IntegrationTest.EntryPoint.WebApi assemblies) to exist, requires the wallet test totals to be 0, 6, 12, 17 and 23 for the five selections (superseded by the 8.5 and 8.7 figures below), with 0 failures, and requires `SelfRegisteredExtensions` to be the only type the build generates into each test root namespace. A second test generates a model with every primitive type (required and optional) with all four modules and requires 65 passing tests. It also adds a class with a non-nullable `string` property that is never initialized to Core alone (no network) and requires `error CS8618`, so the `nullable` warnings-as-errors setting is proven non-vacuous, and it re-runs `scripts/dotnet/list-implicit-using-type-names.cs`, `scripts/dotnet/list-test-framework-type-names.cs` and `scripts/dotnet/list-web-api-type-names.cs` and requires the results to equal the adapter's reserved implicit-using, Xunit and web API framework type lists. It follows the [.NET SDK and NuGet policy](#net-sdk-and-nuget-policy).

Milestone 8.5 changes that gate: `bootstrap` is a fifth project-owning module (it requires `core`, `infra-persistence` and `web-api`), so the selections become `[build]`, `[build, core]`, `[build, core, infra-persistence]`, `[build, core, web-api]`, `[build, core, infra-persistence, web-api]` and `[build, bootstrap, core, infra-persistence, web-api]`, with 0, 6, 12, 17, 23 and 26 wallet tests; the primitives model passes 72 tests; the Bootstrap and IntegrationTest.Bootstrap assemblies must exist; the namespaces Bootstrap's generated `GlobalUsings.g.cs` adds to Core's must equal `DOTNET_WEB_SDK_IMPLICIT_USINGS`; and the web API type list is derived from the restored `IntegrationTest.Bootstrap` project.

Milestone 8.7 ([ADR-107](../adr/ADR-107-dotnet-pagination-and-filtering.md)) changes the counts: the wallet totals become 0, 18, 40, 41, 63 and 67 (`core` adds 12 tests, `infra-persistence` 16, `web-api` 12 and `bootstrap` 1), the primitives model passes 178 tests, and the script-staleness check of the three type-name lists passes without regenerating them, because no new framework namespace is imported. `smoke:dotnet` extends its path arrays to 81 files (the purity and boundary assertions are unchanged).

Milestone 8.8 ([ADR-108](../adr/ADR-108-dotnet-health-checks.md)) changes the counts: the wallet totals become 0, 18, 40, 43, 65 and 69 (`web-api` adds 2 shared tests), the primitives model passes 180 tests, and `smoke:dotnet` extends its path arrays to 82 files. The type-name list staleness check still passes without regeneration.

Milestone 8.9 ([ADR-109](../adr/ADR-109-dotnet-localization.md)) changes the counts: the wallet totals become 0, 18, 40, 72, 94 and 98 (`web-api` adds 26 shared tests and 3 per entity), the primitives model passes 215 tests, and `smoke:dotnet` extends its path arrays to 86 files. The type-name list staleness check still passes without regeneration. A new in-process integration test, `tests/integration/DotNetLocalizationCatalog.integration.test.ts`, runs in `npm test`: it generates four example models, extracts every message-key literal from the generated production sources independently of the rules, asserts each is in every locale's catalog and no catalog key is orphaned, asserts the generated sources contain no `CultureInfo.Current*`, `DefaultThread`, `RequestLocalization`, `AddLocalization`, `IStringLocalizer` or `ResourceManager`, and that two generations are byte-identical.

Milestone 8.10 ([ADR-110](../adr/ADR-110-dotnet-crud.md)) changes the counts: the wallet totals become 0, 30, 60, 98, 128 and 133 (`core` adds 12 tests, `infra-persistence` 8, `web-api` 14 and `bootstrap` 1), the primitives model passes 336 tests (the formulas for update, patch and delete are derived per entity in `dotnet-solution-build.smoke.test.ts`), and `smoke:dotnet` extends its path arrays to 113 files. The type-name list staleness check still passes without regeneration, because `NoContent` and `JsonIgnore` live in namespaces already imported. The .NET smokes run in `.github/workflows/dotnet-golden-path.yml`.

Milestone 8.11 ([ADR-111](../adr/ADR-111-dotnet-sorting.md)) changes the counts again: the wallet totals become 0, 34, 75, 110, 151 and 157 (`core` adds 4 tests, `infra-persistence` 11, `web-api` 8 and `bootstrap` 1), the primitives model passes 406 tests (the sort terms are derived per entity in `dotnet-solution-build.smoke.test.ts`), and `smoke:dotnet` extends its path arrays to 118 files. The type-name list staleness check still passes without regeneration because no new framework namespace is imported.

Milestone 8.12 ([ADR-114](../adr/ADR-114-dotnet-uniqueness.md)) changes the counts once more: the wallet totals become 0, 37, 81, 115, 159 and 167 (`core` adds 3 tests, `infra-persistence` 3 net of the equal-values sort test the unique wallet balance removes, `web-api` 2 and `bootstrap` 2), the primitives model passes 436 tests (it now declares unique attributes of every primitive type and two groups, and its uniqueness terms are derived per entity in `dotnet-solution-build.smoke.test.ts`), and `smoke:dotnet` extends its path arrays to 120 files. The type-name list staleness check still passes without regeneration because no new framework namespace is imported.

Milestone 8.13 ([ADR-116](../adr/ADR-116-dotnet-generated-repository-hygiene.md)) changes only repository artifacts: the wallet profile becomes 121 CREATE operations (120 before) and `build` becomes 7 (6 before), with every selection containing `build` increasing by one README. The wallet and primitives generated test totals remain 167 and 436. `smoke:dotnet` verifies the README golden, selection-scoped content, endpoint names/routes, host-only health/OpenAPI sections, and the tightened `.gitignore`; `smoke:build:dotnet` remains the native build/test validation under the normal SDK/feed skip policy.

Milestone 8.14 ([ADR-117](../adr/ADR-117-dotnet-environment-configuration-and-cors.md)) adds one Bootstrap settings artifact: the wallet profile becomes 122 CREATE operations and `bootstrap` becomes 115; the other module counts remain unchanged. The wallet and primitives generated test totals remain 167 and 436. `smoke:dotnet` verifies both settings files, the CORS configuration and scoped README; `smoke:build:dotnet` passes all 5 native selections; and `smoke:generated-project:dotnet` passes 22 behaviors, including Production OpenAPI 404, Development OpenAPI 200, closed default CORS, exact configured origins, the lone wildcard and mixed-list startup rejection. The standard .NET build and generated-project gates remain required.

`smoke:generated-project:dotnet` is a `toolchain` smoke (ADR-106 D6, extended by ADR-107 D10 and ADR-117). It generates the whole wallet profile, restores, builds (no coded diagnostic except `NU1900`) and tests it (167 passed), starts `dotnet <Root>.Bootstrap.dll` on an ephemeral loopback port in the Production environment and checks twenty-two behaviors over HTTP (twenty on the wallet project and two on a second project generated from `examples/composite-unique-service`): the started process and its configuration; create (`201`, `Location`, body) and read-back (`200`); the `404` contract; `400` responses that name the field and never echo the rejected value; a duplicate identifier answered `409` with the conflicting field names (`id` and the unique `balance`) and no value; a balance another wallet holds rejected with `409` on create, `PUT` and `PATCH`, kept when it is the wallet's own, answered `404` for an unknown wallet before any conflict and free again after a `DELETE`; the paged envelope (exactly the keys `items`, `page`, `size`, `totalItems` and `totalPages`, creation order, totals, a byte-equal repeat, and pages 0, 1 and 2 of size 1) over two wallets with balances `7001.25` and `7002.5`; filtering (identifier `eq`, a `gte` and `lt` range, numeric `eq`, `in`, `ne` and `isnull`); sorting (balance and identifier in both directions, a multi-key sort, three wallets with distinct balances, a repeated field whose first key decides, and a sort composed with a filter and paging whose totals do not change); `400` responses for an invalid `sort` (a missing direction, an empty value, a third segment, an unknown or differently-cased field, an unknown or upper-case direction, an index above zero, the order of page, filter and sort failures, and the Brazilian Portuguese text) with the exact field `sort[i]` and no echo; `400` responses for an invalid `page`, `size` or `filter` with the exact field and no echo; replace, partial update and delete (`PUT` answers `200` with the path identifier winning over a body one and keeps the page position; `PATCH` merges, an empty patch answers `400` on the field `command` and a `null` balance answers `400` `Balance is required.`; `DELETE` answers `204` with no body and a later `GET` and a repeated `DELETE` answer `404` and the page total drops by one; an unknown identifier answers `404` on all three, an invalid `PUT` body and a malformed path identifier answer `400` without echoing the value, and a `PUT` for an unknown identifier answers in Portuguese when asked); and the OpenAPI document (`openapi` `3.1.1`, paths `/wallets` and `/wallets/{id}`, operations `CreateWallet`, `GetWalletById`, `GetWalletPage`, `UpdateWallet`, `PatchWallet` and `DeleteWallet`, and the query parameters `page` and `size` as strings and `filter` and `sort` as arrays of strings), with Production returning 404 and Development returning 200; the probes (`GET /health-check/live` and `/health-check/ready` answer `200`, `text/plain` and `Healthy`, and the bare `/health-check` answers `404`; the exact-paths assertion above shows neither is in the document); CORS (the empty default has no CORS policy, an exact configured origin answers the preflight with that origin and no credentials, a foreign origin is rejected, the lone wildcard answers `*` without credentials, and a mixed wildcard/explicit list fails startup clearly); Portuguese (`Accept-Language: pt-BR` on an invalid create, an unknown identifier, a malformed identifier and an invalid page, size and filter: message, `fields[].message`, `Content-Language: pt-BR`, body parsed as JSON); quality and regional negotiation (`de;q=1.0, pt;q=0.1` and `pt-PT` select `pt-BR`, and a duplicate identifier answers a localized `409`); the composite project (a repeated group of `balance` and `externalId` answers `409` on create, `PUT` and `PATCH` with both field names, in English and Portuguese, a partial match and the product's own values are accepted, and two products that tie on a balance keep creation order in both directions); and the English fallback (`fr-FR`, `xx-SECRET`, `pt;q=high`, `pt;q=0`, `*` and no header answer `en` with `Content-Language: en`, never echo the tag and write no `Vary` header). Teardown stops the process tree and removes the generated project. Without the SDK or the NuGet feed it skips with the subject ".NET generated project smoke"; with `CODEGEN_REQUIRE_DOTNET_SMOKE=true` it fails instead. CI runs it after the build smoke with that flag.

## CI workflows

The repository contains one generator pipeline, one pipeline per language Golden Path, and the mutation workflow:

- `.github/workflows/continuous-integration.yml` (Continuous Integration): the generator itself. Job `validate` runs lint, typecheck, build, `npm run test:coverage`, the coverage report check and SonarCloud on Node.js 22; job `generator-node-compatibility` runs lint, typecheck, build and `npm test` on Node.js 24. Neither job installs Java or .NET, and `npm test` runs only the Vitest `unit` project: every smoke that can invoke Maven, the rest-filter and querydsl-filter smokes included, is in the `toolchain` project, because hosted runners ship Maven and a smoke that runs whenever `mvn` is on the PATH made this pipeline depend on Maven Central (run 49981494302, 2026-12-17). The Java pipeline runs those smokes with the flag.
- `.github/workflows/java-golden-paths.yml` (Java Golden Paths): two parallel jobs on Node.js 22 and Java 25. `java-spring-clean` runs `smoke` and `smoke:maven`; `java-spring-clean-multimodule` runs `smoke:java-multimodule` and every multi-module Maven smoke family, including the Maven reactor smoke, with `CODEGEN_REQUIRE_MAVEN_SMOKE=true`. The Testcontainers smoke runs last, with `CODEGEN_REQUIRE_DOCKER_SMOKE=true` and `TESTCONTAINERS_RYUK_DISABLED=true`, so an external Docker registry failure cannot skip the Maven smokes. It is preceded by a SHA-pinned `docker/login-action` step that authenticates Docker Hub pulls with the repository secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` (a read-only Docker Hub access token), because anonymous pulls from the shared runner IPs hit the Docker Hub pull limit.
- `.github/workflows/nestjs-golden-path.yml` (NestJS Golden Path): `smoke:nestjs` and the in-memory and TypeORM generated-project smokes with `CODEGEN_REQUIRE_NPM_SMOKE=true`, on Node.js 22. The boundary, container, persistence and auditing smokes run inside `npm test` in the generator pipeline.
- `.github/workflows/dotnet-golden-path.yml` (.NET Golden Path): `smoke:dotnet`, the structural and real-container `smoke:container:dotnet` with `CODEGEN_REQUIRE_DOCKER_SMOKE=true`, the .NET solution build smoke and the .NET generated project smoke with `CODEGEN_REQUIRE_DOTNET_SMOKE=true`, on Node.js 22 with the SDK installed by `actions/setup-dotnet` from the golden `global.json`.
- `.github/workflows/mutation-testing.yml`: scheduled and manual mutation testing.

Trigger policy. The generator pipeline runs on every push to `main` except documentation (`**/*.md`, `docs/**`) and changes to the other workflow files, and on every pull request. Each language pipeline runs on push and pull request to `main` for every change except documentation, the paths owned by the other two languages (their adapter package, `profiles/<language>-*`, `template-packs/<language>-*`, `tests/golden/<language>-*`, their smoke files and smoke support module, their integration tests and, for NestJS, `examples/nestjs-*`) and the other workflow files. Everything else is shared and triggers every pipeline: `packages/core`, `packages/cli`, the template engine and file writer packages, `examples/` (`wallet-service` is used by all three languages), `tests/support`, `package.json`, `package-lock.json`, the TypeScript and Vitest configuration. The filters list exclusions after an allow-all `**`, so a new shared file triggers every pipeline by default. Every workflow also has `workflow_dispatch`. A failure in one language's toolchain or registry (Maven Central, Docker Hub, the npm registry, nuget.org) therefore turns only that pipeline red.

## Change-type validation matrix

| Change type | Minimum relevant gates | Additional gates |
| --- | --- | --- |
| Documentation only | UTF-8/final-newline check, practical Markdown link check, `git diff --check` | Typecheck/build/tests only if docs generation or executable examples changed. |
| TypeScript logic | `npm run typecheck`, `npm run lint`, `npm run build`, focused tests, `npm test`, `git diff --check` | Coverage when requested or when risk is broad. |
| Model schema or IR | Typecheck, build, focused validation tests, integration tests, default tests | Golden tests when output changes. |
| Technology adapter | Typecheck, build, adapter tests, focused integration tests, default tests | Generated-output smoke for affected profile. |
| Rule or transformer | Typecheck, build, focused rule/transformer tests, golden tests, default tests | Relevant smoke for affected generated behavior. |
| Template or producer | Typecheck, build, golden tests, focused integration tests, default tests | Relevant smoke; Maven smoke when generated Java compile/runtime behavior changes. |
| Profile or module manifest | Typecheck, build, integration tests, dry-run verification, default tests | Relevant smoke and Maven smoke for generated Java profile changes. |
| Generated Java runtime behavior | Typecheck, build, golden tests, relevant smoke, Maven smoke | Full reactor smoke for cross-module runtime or release-readiness changes. |
| Generated TypeScript/NestJS output | Typecheck, build, golden tests, `npm run smoke:nestjs`, `npm run smoke:boundaries:nestjs` | `npm run smoke:generated-project:nestjs` with `CODEGEN_REQUIRE_NPM_SMOKE=true` when generated NestJS build or runtime behavior changes. |
| Profile option (`--option`) | Typecheck, build, `npm run smoke:persistence:nestjs`, `npm run smoke:nestjs`, `npm run smoke:boundaries:nestjs`, `npm run smoke:container:nestjs` | `npm run smoke:generated-project-typeorm:nestjs` with `CODEGEN_REQUIRE_NPM_SMOKE=true` when the non-default variant's build or runtime behavior changes. The default variant's goldens must come out byte-identical, which is what shows the option did not disturb it. |
| CI workflow | Syntax review, `git diff --check`, relevant local equivalent commands where practical | Remote CI result after push/PR. |

Hardening Package 1 ([ADR-112](../adr/ADR-112-input-and-output-path-hardening.md)) changes no generated output, so no toolchain smoke is required for it. `npm test` is now 108 files and 1305 tests. The CLI smoke (`npm run smoke`, 7 tests) generates unsafe Java and NestJS models into a temporary directory and asserts that each is rejected with `JAVA00x`, `NESTJS00x` or `FILEPLAN002` and that the output directory is never created; the adapters' tests enumerate every Java producer to assert each runs the validator.

Do not run all Maven smoke suites for documentation-only work unless executable files, generated expectations, CI behavior, or validation policy changes require it.
