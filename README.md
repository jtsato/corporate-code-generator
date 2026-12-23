# Corporate Code Generator

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Lines of code](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=ncloc)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=coverage)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Security issues](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=software_quality_security_issues)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=jtsato_corporate-code-generator&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=jtsato_corporate-code-generator)

Describe your entities in a YAML model and get a ready-to-run, tested application that follows a corporate Golden Path. Generation is deterministic: the same model, profile, and versions always produce the same files, and no AI service is involved at generation time.

## Golden Paths

| Profile | Stack | Options |
| --- | --- | --- |
| `java-spring-clean-multimodule` | Java, Spring Boot, Maven multi-module, JPA/Querydsl. The most complete path. | - |
| `nestjs-clean-architecture` | TypeScript, NestJS. | `persistence=memory` (default) or `typeorm` |
| `dotnet-clean-architecture` | C#, ASP.NET Core minimal APIs. | `persistence=memory` (default) or `efcore` |
| `java-spring-clean` | Java, Spring Boot, single Maven module. A minimal skeleton, not a complete application. | - |

The Java multi-module, NestJS, and .NET paths generate a Clean Architecture application with a framework-free core, REST CRUD with paging, filtering, and sorting, soft delete and restore, validation, English/Portuguese messages, health checks, container packaging, generated tests, and CI configuration. Profile versions, module lists, file counts, and the exact capability inventory per profile are measured in [Current State](docs/project/CURRENT-STATE.md).

## Prerequisites

- Node.js 22.13 or later and npm, to build and run the generator.
- To run a generated application: Java and Maven, Node.js, or the .NET 10 SDK pinned by the generated `global.json`, depending on the profile.
- Docker, only for generated containers and Testcontainers-based integration tests.

## Install

```bash
git clone https://github.com/jtsato/corporate-code-generator.git
cd corporate-code-generator
npm ci
npm run build
```

The CLI is `node packages/cli/dist/index.js`; it prints its usage as `codegen`. The examples below call it through `node`.

## Quick start

Validate the example model:

```bash
node packages/cli/dist/index.js validate examples/wallet-service/model.yaml
```

Preview the File Plan without writing anything:

```bash
node packages/cli/dist/index.js generate examples/wallet-service/model.yaml \
  --profile java-spring-clean-multimodule \
  --dry-run
```

Generate the application. The output directory must already exist:

```bash
mkdir generated
node packages/cli/dist/index.js generate examples/wallet-service/model.yaml \
  --profile java-spring-clean-multimodule \
  --output generated
```

Run it:

```bash
cd generated
sh run.sh app      # or: mvn spring-boot:run -pl configuration -am
sh run.sh verify   # full build with tests and coverage
```

The generated project has its own `README.md` with the commands for its stack, as do the NestJS and .NET projects.

To pick a technology option, pass `--option`. From the repository root:

```bash
mkdir generated-nestjs
node packages/cli/dist/index.js generate examples/nestjs-wallet-service/model.yaml \
  --profile nestjs-clean-architecture \
  --option persistence=typeorm \
  --output generated-nestjs
```

Omitting `--option` uses the profile default. An unknown option or value fails the run and lists what the profile accepts.

## Describe your model

A minimal model:

```yaml
schemaVersion: "1.0"

application:
  name: wallet-service
  namespace: io.github.jtsato.walletservice

entities:
  - name: Wallet
    attributes:
      - name: id
        type: uuid
        identifier: true
        required: true
      - name: balance
        type: decimal
        required: true
```

Attribute types are semantic; each Golden Path maps them to its own platform types:

| Type | Meaning |
| --- | --- |
| `string` | Text |
| `boolean` | True or false |
| `int32`, `int64` | 32-bit and 64-bit integers |
| `decimal` | Exact decimal number |
| `uuid` | UUID |
| `date` | Calendar date |
| `datetime` | Date and time with offset |

Attribute and entity settings:

- `identifier: true` marks the entity identifier; `required: true` makes a value mandatory.
- `unique: true` on an attribute, or `uniqueGroups: [[a, b]]` on an entity, rejects duplicates with HTTP 409.
- `audited: true` on an entity adds read-only `createdAt` and `updatedAt` timestamps.
- `plural` on an entity (schema `1.1`) overrides the derived plural used in routes and names.

Schema `1.1` adds `many-to-one` relationships:

```yaml
schemaVersion: "1.1"
entities:
  - name: Order
    attributes: [...]
    relationships:
      - name: customer
        target: Customer
        cardinality: many-to-one
        required: true
```

`java-spring-clean-multimodule` and `dotnet-clean-architecture` (with `persistence=memory` and `persistence=efcore`) generate relationships; every other profile, and a module selection without all the modules a relationship needs, rejects a model with relationships with `GEN001`. See [`examples/customer-order-service`](examples/customer-order-service/model.yaml), [ADR-125](docs/adr/ADR-125-relationship-model-foundation.md) and, for .NET, [ADR-134](docs/adr/ADR-134-dotnet-relationship-naming-and-mapping.md).

More models are in [`examples/`](examples/), including uniqueness groups (`composite-unique-service`) and auditing (`audited-wallet-service`).

## CLI reference

```text
codegen validate <model>
codegen generate <model> --profile <profile-id> [--module <module-id> ...] [--option <id>=<value> ...] [--output <directory>] [--dry-run]
codegen batch
```

- `validate` checks the model structurally and semantically.
- `generate` builds and validates the complete File Plan, then either prints it (`--dry-run`) or writes it to `--output`, which must exist. `--module` limits generation to the named modules and the modules they require; repeat it for several. `--option` selects a profile technology option.
- `batch` reads one JSON request per line from stdin, each with the usual `generate` arguments, for example `{"id":"wallet","args":["generate","examples/wallet-service/model.yaml","--profile","java-spring-clean-multimodule","--dry-run"]}`, and writes one JSON response line per request: the planned operations and counts, or `ok: false` with errors. Later requests still run after a failure, and the process exits nonzero if any request failed. See [ADR-124](docs/adr/ADR-124-generator-batch-mode.md).

## Limitations

- Generation creates new projects only: no overwrite, merge, incremental update, or rollback.
- The output directory must exist before generation.
- Profiles and template packs are resolved locally; template packs are trusted, not sandboxed.
- A partial `--module` selection is not guaranteed to be an independently runnable application.
- No authentication, authorization, deployment, or schema migrations are generated.
- Relationships are `many-to-one` only, and only in `java-spring-clean-multimodule` and `dotnet-clean-architecture`.

Planned and optional work is tracked in the [Roadmap](ROADMAP.md).

## Contributing

The contribution workflow is in [Contributing](CONTRIBUTING.md). Typecheck, build, test, smoke, and mutation commands are in [Quality Gates](docs/project/QUALITY-GATES.md).

## Learn more

- [Documentation index](docs/README.md)
- [Solution Specification](docs/SOLUTION-SPECIFICATION.md)
- Reference architectures:
  - [Java](docs/target-architecture/REFERENCE-ARCHITECTURE.md)
  - [NestJS](docs/target-architecture/NESTJS-REFERENCE-ARCHITECTURE.md)
  - [.NET](docs/target-architecture/DOTNET-REFERENCE-ARCHITECTURE.md)
- [Capability Taxonomy](docs/target-architecture/CAPABILITY-TAXONOMY.md)
- [ADR index](docs/adr/README.md)
- [Current State](docs/project/CURRENT-STATE.md)
- [Quality Gates](docs/project/QUALITY-GATES.md)
- [Roadmap](ROADMAP.md)
- [Contributing](CONTRIBUTING.md)
- [Agent instructions](AGENTS.md)
