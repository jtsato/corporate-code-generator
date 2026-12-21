# Corporate Code Generator

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)

Corporate Code Generator is a deterministic, model-driven application scaffolding platform. It transforms an application model, a Golden Path profile, versioned rules, and templates into a planned set of generated artifacts.

AI can assist development of the generator, models, tests, templates, and documentation, but AI is not part of the generation runtime.

## Principles

- The model and IR express semantic intent, not framework concepts.
- Rules and transformers make generation decisions.
- Technology adapters map semantic concepts to technology-specific representations.
- Templates render prepared template models; they do not decide what to generate.
- Rendering produces content, and filesystem mutation happens only through a validated File Plan.
- Identical declared inputs and versions must produce identical output.

## Golden Paths

- `java-spring-clean`: single-module Java/Spring Clean Architecture scaffold.
- `java-spring-clean-multimodule`: multi-module Java/Spring Clean Architecture scaffold with build, core, REST entrypoint, database infrastructure, and configuration modules.
- `nestjs-clean-architecture`: TypeScript/NestJS Clean Architecture scaffold with build, core, persistence infrastructure, web-api, and bootstrap modules.
- `dotnet-clean-architecture`: C#/.NET Clean Architecture solution with build, core, infra-persistence, web-api and bootstrap modules, a `persistence` option (`memory` by default or EF Core/Npgsql over PostgreSQL), framework-free Core ports, validation, CRUD, paging/filtering/sorting, uniqueness conflicts, localized minimal-API REST endpoints, OpenAPI, health probes, Docker/Compose packaging and generated GitHub Actions CI. The EF Core variant uses SQLite in-memory generated tests and external schema management; the default remains runnable without a database.

For measured profile versions, module selections, artifact counts, implemented runtime capabilities, scripts, smoke files, and CI state, see [Current State](docs/project/CURRENT-STATE.md).

## What the generator does today

The product is a generator of application scaffolds, not a single Wallet application. It reads a declarative YAML application model, validates it, resolves a local Golden Path and template pack, builds a validated File Plan, and either previews or writes the generated artifacts.

The application model supports applications, entities, primitive attributes (`string`, `boolean`, `int32`, `int64`, `decimal`, `uuid`, `date`, and `datetime`), identifiers, required values, attribute uniqueness, composite unique groups, and optional auditing fields. It can also express validated many-to-one relationships and explicit plurals. Generation uses explicit plurals and rejects relationships until implemented. See [Current State](docs/project/CURRENT-STATE.md) for supported schema versions, [ADR-125](docs/adr/ADR-125-relationship-model-foundation.md) for the relationship boundary and [ADR-126](docs/adr/ADR-126-shared-plural-naming.md) for plural naming and migration.

The CLI currently provides:

- `validate` for structural and semantic model validation;
- `generate` for complete or module-scoped generation;
- `--dry-run` for printing the File Plan without filesystem writes;
- deterministic generation from identical declared inputs and versions.

### Generated application capabilities

The Java multi-module Golden Path is the most complete path. It generates a Clean Architecture Spring Boot application with Maven modules for build, Core, REST, persistence, and configuration. Its generated runtime includes:

- REST collection reads with filtering, paging, and sorting;
- find-by-id, create, full update, partial update, and delete;
- soft delete, deleted-record queries, and restore;
- Spring Data JPA, Querydsl, and an in-memory H2 runtime datasource;
- validation, standard REST errors, English/Portuguese i18n, CORS, OpenAPI, and environment profiles;
- optional attribute/composite uniqueness and auditing (`createdAt`/`updatedAt`);
- `many-to-one` relationships (lazy mapping, named foreign keys, parent row locks, restrict delete and a read-only `GET /parents/{id}/children` sub-resource; example: `examples/customer-order-service`);
- Actuator health checks, Docker/Compose packaging, generated tests, architecture and coverage gates, developer scripts, and CI configuration.

The NestJS Golden Path is the second path. It generates a Clean Architecture TypeScript/NestJS application with a framework-free Core. Its generated runtime includes:

- REST collection reads with pagination, deterministic sorting, and `eq`/`ne` filtering;
- find-by-id, create, full update, partial update, and delete;
- soft delete, deleted-record queries, and restore;
- in-memory persistence by default, or TypeORM over PostgreSQL through the `persistence` profile option;
- validation, response envelopes, Swagger UI, English/Portuguese `nestjs-i18n` catalogs with an explicit locale-negotiation policy, environment configuration, and environment-driven CORS;
- identifier/attribute/composite uniqueness with HTTP 409 conflicts, and optional auditing (`createdAt`/`updatedAt`) driven by a Core clock port;
- health checks, Docker/Compose packaging, a generated ESLint layer-boundary configuration, generated Jest/Supertest tests, repository hygiene files, and a GitHub Actions workflow.

The detailed measured inventory and profile-specific endpoint tables are maintained in [Current State](docs/project/CURRENT-STATE.md).

## What is still missing

The [NestJS Parity Gap Plan](docs/project/NESTJS-PARITY-GAP-PLAN.md) is closed, but the NestJS path still has open items. Its TypeORM option targets PostgreSQL yet has only been exercised against SQLite, never a live PostgreSQL server. It does not generate Testcontainers-based persistence tests, mutation testing, or a coverage threshold gate, all of which the Java path has.

The generator platform itself still does not model or generate:

- relationships other than `many-to-one`, and `many-to-one` outside the Java multi-module profile;
- authentication, authorization, or security-provider integration;
- optimistic locking, ETags, or conditional requests;
- databases other than H2, PostgreSQL, and SQLite, schema migrations, Entity Graphs, MapStruct, or P6Spy;
- deployment, Kubernetes/Helm, Terraform, or broader infrastructure-as-code;
- additional languages and architectural styles beyond the current Golden Paths;
- remote profile/template registries, plugin systems, or a public marketplace.

Generation currently targets new local scaffolds. Overwrite, merge, incremental update, rollback, and safe execution of untrusted template packs are not implemented. Output roots must already exist, and partial module selections are not guaranteed to be independently runnable unless explicitly covered by a quality gate.

These gaps are tracked in the [Roadmap](ROADMAP.md); the reference architecture documents describe intended future capabilities and must not be read as claims that those capabilities already exist.

## Prerequisites

- Node.js 22.13 or later (required by the ESLint 10 and Vitest 5 development toolchain).
- npm.
- Java and Maven only when running generated Java or Maven smoke validations.
- A .NET 10 SDK in the band pinned by the generated `global.json` (see [Current State](docs/project/CURRENT-STATE.md)) and access to the NuGet feed (or a warm package cache), only for the .NET build smoke and the .NET generated-project smoke (`npm run smoke:generated-project:dotnet`), which also boots the generated application on a loopback port.

Install dependencies from the repository root:

```bash
npm install
```

## Validate the generator

```bash
npm run typecheck
npm run build
npm test
```

Additional smoke and Maven validation commands are documented in [Quality Gates](docs/project/QUALITY-GATES.md).

## Validate a model

After building the CLI:

```bash
node packages/cli/dist/index.js validate examples/wallet-service/model.yaml
```

## Preview generation with dry-run

Dry-run prints the File Plan without writing files:

```bash
node packages/cli/dist/index.js generate examples/wallet-service/model.yaml \
  --profile java-spring-clean-multimodule \
  --module core \
  --dry-run
```

## Generate files

The output directory must already exist:

```bash
mkdir generated
node packages/cli/dist/index.js generate examples/wallet-service/model.yaml \
  --profile java-spring-clean-multimodule \
  --output generated
```

## Generate repeatedly in one process

`batch` accepts one JSON request per nonblank stdin line. Each request carries
the usual `generate` arguments and receives one JSON response line on stdout:

```text
node packages/cli/dist/index.js batch
{"id":"wallet","args":["generate","examples/wallet-service/model.yaml","--profile","java-spring-clean-multimodule","--dry-run"]}
```

A successful response contains ordered `{kind,targetPath}` operations and
`summary.operations`/`summary.create` counts, without generated file content.
Failed requests contain `ok: false` and `errors`; later requests still run.
For physical generation, replace `--dry-run` with `--output <existing-directory>`.
Relative paths resolve from the process working directory. Close stdin to
finish the batch; the process exits nonzero if any request failed. See
[ADR-124](docs/adr/ADR-124-generator-batch-mode.md) for the protocol and safety
contract.

Batch performance measurements are recorded in [Current State](docs/project/CURRENT-STATE.md#generator-batch-mode-validation). They are informational; the CLI makes no `10×` speed guarantee.

## Select a profile option

A profile may declare technology options: implementation choices inside a
capability, in the sense [ADR-017](docs/adr/ADR-017-capability-taxonomy-and-profile-options.md)
gave the term. The NestJS profile declares `persistence`, which selects between
the in-memory adapter and TypeORM over PostgreSQL:

```bash
mkdir generated
node packages/cli/dist/index.js generate examples/nestjs-wallet-service/model.yaml \
  --profile nestjs-clean-architecture \
  --option persistence=typeorm \
  --output generated
```

Omitting `--option` uses the value the profile declares as its default, which
for `persistence` is `memory`. An unknown option or an unaccepted value fails
the run and names what the profile allows.

## Repository structure

```text
packages/                 TypeScript workspaces for core, adapters, CLI, template engine, and file writer
profiles/                 Golden Path profile manifests
template-packs/           Versioned artifact templates and manifests
examples/                 Input application models
tests/                    Integration, golden, and smoke tests
docs/                     Product, architecture, target architecture, ADR, and project documentation
```

## Documentation

- [Documentation index](docs/README.md)
- [Roadmap](ROADMAP.md)
- [Current State](docs/project/CURRENT-STATE.md)
- [Quality Gates](docs/project/QUALITY-GATES.md)
- [Solution Specification](docs/SOLUTION-SPECIFICATION.md)
- [Generated Java Reference Architecture](docs/target-architecture/REFERENCE-ARCHITECTURE.md)
- [NestJS Reference Architecture](docs/target-architecture/NESTJS-REFERENCE-ARCHITECTURE.md)
- [.NET Reference Architecture](docs/target-architecture/DOTNET-REFERENCE-ARCHITECTURE.md)
- [.NET Parity Gap Plan](docs/project/DOTNET-PARITY-GAP-PLAN.md)
- [Capability Taxonomy](docs/target-architecture/CAPABILITY-TAXONOMY.md)
- [ADR index](docs/adr/README.md)
- [Contributing](CONTRIBUTING.md)
- [Agent instructions](AGENTS.md)

## Current limitations

- Profiles, template packs, and module selections are resolved locally.
- Output roots must exist before physical generation.
- The Application Model remains intentionally small and expresses `many-to-one` relationships (generated only by `java-spring-clean-multimodule`; every other profile rejects them with `GEN001`) but not security, deployment, or advanced operational intent.
- Partial module selections can be structural and are not guaranteed to be independently runnable.
- Current capability status is tracked in [Current State](docs/project/CURRENT-STATE.md); future work is tracked in the [Roadmap](ROADMAP.md).
