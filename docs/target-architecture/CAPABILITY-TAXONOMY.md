# Capability Taxonomy and Profile Options

This document defines the vocabulary used to describe generated-application capabilities and profile options. It does not record current artifact counts or milestone history; use [Current State](../project/CURRENT-STATE.md) for measured facts and [Roadmap](../../ROADMAP.md) for release status.

The normative taxonomy decision is [ADR-017](../adr/ADR-017-capability-taxonomy-and-profile-options.md). The generated Java architecture is described in [Generated Java Reference Architecture](REFERENCE-ARCHITECTURE.md).

## Core mental model

The generator distinguishes five concepts:

| Concept | Meaning | Examples |
| --- | --- | --- |
| Physical module | Maven/source ownership and dependency boundary | `core`, `entrypoints-rest`, `infra-database`, `configuration` |
| Capability | Coherent generated behavior and artifact set | `archunit`, `openapi`, `global-error-handling`, `paging`, `filtering`, `crud` |
| Technology option | Implementation selected inside a capability | `persistence.type: jpa`, `dynamicQueries: querydsl` |
| Environment option | Runtime exposure/configuration by environment | `openapi.ui.enabled`, CORS origins, datasource variables |
| Quality capability | Build/test verification behavior | `jacoco`, `pit`, `archunit`, Maven reactor smoke |

A capability is not an alias for a template, and a physical module is not a capability. A capability may emit artifacts into several physical modules. A technology option may constrain which capabilities are valid.

The term common artifact set is documentary: it groups related artifacts that belong to existing layers. It does not introduce a new schema entity.

## Capability ownership

| Capability area | Primary generated owner | Notes |
| --- | --- | --- |
| Domain model | `core` | Technology-neutral domain state and behavior. |
| Use cases and ports | `core` | Application policy and inward-facing contracts. |
| REST API | `entrypoints-rest` | HTTP representation and parsing. |
| Persistence | `infra-database` | Technology-specific adapters implementing Core ports. |
| Runtime wiring | `configuration` | Spring composition and environment configuration. |
| Build | `build` | Reactor/build metadata. |
| Quality | Usually `configuration` plus build metadata | Architecture tests, coverage configuration, generated CI. |

## Baseline capabilities

The current Java multi-module Golden Path includes a baseline set of architecture, runtime, and quality capabilities. Current support and counts are listed in [Current State](../project/CURRENT-STATE.md).

Conceptually, baseline capabilities include:

- Maven reactor build foundation;
- generated Core domain/application structure;
- REST entrypoint foundation;
- database infrastructure foundation;
- explicit Spring wiring;
- ArchUnit guardrails;
- JaCoCo-oriented quality configuration;
- global REST error handling;
- basic i18n;
- property-driven CORS;
- OpenAPI specification;
- environment configuration profiles;
- Core self-validation;
- Core paging model;
- Spring Data paging adapter;
- Core filter model;
- REST filter contract;
- Querydsl filter mapper and runtime integration;
- filtered paging runtime;
- REST filtered paging;
- REST sorting;
- find-by-id runtime and REST integration;
- create runtime and REST integration;
- update runtime and REST integration;
- partial update (PATCH) runtime and REST integration;
- delete runtime and REST integration with soft-delete persistence.
- attribute-level and composite active uniqueness.
- deleted-only queries and restore routes.
- opt-in auditing (`createdAt`/`updatedAt`).

## Explicit opt-in or future capabilities

The following require explicit future profile selection, environment configuration, or independent ADRs before becoming defaults:

- Swagger UI exposure beyond local/test policy;
- PIT mutation testing as a mandatory gate;
- Docker and Docker Compose;
- Testcontainers;
- security foundation;
- resource server integration;
- Keycloak provider integration;
- additional databases;
- Querydsl MongoDB;
- JPA Entity Graph;
- MapStruct;
- P6Spy;
- optimistic locking;
- ETags and conditional requests;
- relationship-driven generation;
- deployment and infrastructure scaffolding.

Security is split into provider-neutral capabilities and provider options. Keycloak is not implied merely because security is enabled.

## Core dependency boundary

The Core may use stable, technology-neutral contracts where explicitly adopted, such as Jakarta Validation API. The Core must not depend on:

- `org.springframework.*`;
- JPA or Hibernate implementation details;
- persistence, web, or security-provider annotations;
- REST representation classes;
- concrete database or framework runtime types.

Provider dependencies such as Hibernate Validator can be supplied by runtime/test composition, but they must not define the Core contract.

## Validation policy

| Validation context | Preferred style | Support |
| --- | --- | --- |
| Simple immutable domain object | Constructor-driven self-validation | Current Java baseline |
| Validation requiring service/configuration dependencies | Factory or service driven | Future design guidance |
| Validation requiring persistence/external infrastructure | Port driven | Future design guidance |

Generated validation must stay deterministic. REST DTO validation is separate from Core self-validation and must be adopted explicitly when expanded.

## Error response contract

The Java Golden Path uses `ResponseStatus` as the canonical REST error body. It belongs to `entrypoints-rest`, not Core. Core exceptions carry stable keys/defaults; REST translates them to HTTP-specific responses.

The baseline response has:

- numeric HTTP status code;
- general message;
- deterministic field-level errors.

Additional fields such as timestamp, path, trace ID, exception details, and stack traces are not default contract fields.

## Locale policy

Baseline locale policy:

- default locale: `en`;
- supported locales documented by the generated message bundles;
- input through standard `Accept-Language`;
- fallback from exact locale to base language where applicable, then default.

Cookie persistence and custom locale mutation headers or query parameters are not defaults.

## Paging, filtering, and sorting boundary

Core paging and filtering are technology-neutral. REST parsing is an entrypoint concern. Querydsl mapping is an infrastructure concern.

Baseline REST paging policy:

- zero-based page numbering;
- default page `0`;
- default size `20`;
- deterministic validation through generated Core/rest paths;
- sort fields restricted by an allowlist generated from entity attributes.

Search and advanced filtering intent are not inferred beyond adopted capability behavior. Future model extensions must declare richer search semantics explicitly.

NestJS collection sorting is implemented and supported at the current generated-profile
level. The Web API parses repeatable `sort=<property>:<direction>` values with a
generated property allowlist, Core carries immutable semantic sort orders, and the
generated in-memory repository applies filter, sort, then page deterministically. The
milestone 7.18 dependency-enabled generated-project, NestJS, Java, and Maven gates
passed. This support does not imply database or ORM ordering.

## Persistence technology options

Current persistence support uses JPA-oriented infrastructure in the generated Java Golden Path. Conceptual future options include:

```text
persistence.type: jpa | mongodb
dynamicQueries: none | querydsl
integrationTests: h2 | testcontainers
```

Entity Graph and relationship-specific fetch plans require relationship semantics in the Application Model before they can be generated safely.

## Quality options

| Quality capability | Default posture |
| --- | --- |
| ArchUnit | Baseline for generated multi-module architecture guardrails. |
| JaCoCo | Baseline quality capability for coverage-oriented reporting. |
| Maven reactor smoke | Baseline release/readiness gate for generated Java runtime. |
| PIT | Opt-in; not a default pull-request gate. |
| Testcontainers | Opt-in and technology-specific. |
| Docker Compose | Local developer convenience, not the primary CI integration-test primitive. |

Validation command policy is maintained in [Quality Gates](../project/QUALITY-GATES.md).

## OpenAPI, UI, and environment options

OpenAPI specification generation is baseline for the Java multi-module Golden Path. Swagger UI is environment-gated and must not be assumed safe for production exposure by default.

Illustrative option vocabulary:

```text
openapi.spec: enabled
openapi.ui: local-only
environment.local: openapi.ui
environment.test: openapi.ui
environment.prod: openapi.ui.disabled
```

## Security and authorization options

Security remains future work. The conceptual split is:

- `security-foundation`;
- `security-resource-server`;
- `security-keycloak`;
- `security-test`.

Authorization intent should be modelled semantically, not hardcoded as framework/provider strings in templates. A technology adapter may translate semantic authorization intent into provider-specific authorities.

## Profile option vocabulary

The following vocabulary is approved conceptually but is not a current schema contract:

```text
capabilities:
  archunit: enabled
  jacoco: enabled
  global-error-handling: enabled
  i18n: basic
  cors: configured
  openapi.spec: enabled
  openapi.ui: local-only
  core-paging: enabled
  core-filter: enabled

options:
  persistence.type: jpa
  dynamicQueries: none | querydsl
  integrationTests: h2 | testcontainers
  security.provider: none | keycloak
  mapping: manual | mapstruct
  sqlDiagnostics: disabled | p6spy

environment:
  local: openapi.ui, developer conveniences
  test: h2, archunit
  prod: environment-supplied datasource/secrets
```

Future schema work must validate incompatible combinations, such as a provider option without its owning capability.

## Support matrix

| Area | Current posture | Notes |
| --- | --- | --- |
| Java Clean Architecture single-module | Supported | Current measured facts are in Current State. |
| Java Clean Architecture multi-module | Supported | Current measured facts are in Current State. |
| REST read/filter/page/sort | Supported in Java multi-module | See Generated Java Reference Architecture. |
| REST create/update/partial update | Supported in Java multi-module | PUT is full replacement; PATCH tracks supplied fields and explicit null. |
| Delete runtime and REST integration | Supported in Java multi-module | Soft delete retains the row, filters tombstones from normal flows, and repeated delete returns not found rather than being idempotent. |
| Attribute-level active uniqueness | Supported in Java multi-module | `unique: true` uses a composite constraint with the technical deletion scope, allowing reuse after soft delete. |
| Composite active uniqueness | Supported in Java multi-module | `uniqueGroups` declares attribute-name tuples; each tuple is constrained with the technical deletion scope and checked against active rows. |
| Deleted-only queries and restore | Supported in Java multi-module | Explicit `/deleted` query routes return tombstone views; `POST /{id}/restore` returns 204, with 404/409 error semantics. |
| NestJS Clean Architecture generated Core validation and tests | Supported in NestJS Golden Path | Create commands and find-by-id queries validate semantic primitive values in framework-free Core; colocated Jest tests cover validation short-circuiting and gateway delegation; the web layer maps violations to HTTP 400. |
| NestJS HTTP response envelopes | Supported in NestJS Golden Path | Web controllers return a transport-level `HttpResponse<T>`; a global interceptor applies status and headers while preserving the response body shape. |
| NestJS pagination and filters | Supported in NestJS Golden Path | Collection endpoints expose bounded zero-based paging and `eq`/`ne` filter expressions; Core owns semantic page/filter models and the web layer parses query syntax. |
| NestJS health checks | Supported in NestJS Golden Path | Generated liveness and readiness endpoints return a stable `UP` status through the response transport. |
| NestJS package-backed i18n | Supported in NestJS Golden Path | Generated `nestjs-i18n` 10.6.0 JSON catalogs use the explicit `negotiateLanguage()` policy plus `SupportedLanguageResolver`, English fallback, Portuguese selection, quality weights, allowlist and tag collapse; Core retains only a framework-free i18n contract. |
| NestJS generated e2e tests | Supported in NestJS Golden Path | Generated Jest/Supertest tests boot the application and cover the generated HTTP contracts. |
| NestJS CRUD | Supported in NestJS Golden Path | Generated Core, persistence, web-api, and bootstrap artifacts provide create, read, full replacement PUT, presence-based PATCH, and soft DELETE. Deleted-only queries and restore are supported under both persistence options. |
| NestJS sorting | Supported at current generated-profile level; final gates passed | Collection endpoints accept repeatable `sort=<property>:<direction>` values with exact lowercase `asc`/`desc`, generated property allowlists, stable deterministic ordering, and the existing structured HTTP 400 contract for invalid values. This milestone does not add database/ORM ordering, nested or joined fields, computed fields, configurable null ordering, case-insensitive ordering, a default sort, a schema/profile option, or Java changes. |
| NestJS soft delete and restore | Supported in NestJS Golden Path | `DELETE` retains tombstones; active rows exclude tombstones; `GET /{entities}/deleted`, `GET /{entities}/deleted/{id}` and `POST /{entities}/{id}/restore` are generated. Identifiers remain reserved while active business unique values are reusable. |
| NestJS ORM/database persistence | Supported in NestJS Golden Path | `memory` is the default; `typeorm` targets PostgreSQL as the configured runtime. Generated persistence assertions use SQLite; live PostgreSQL verification is environment-gated and was not connected by the NestJS gate. |
| NestJS uniqueness | Supported in NestJS Golden Path | In-memory persistence rejects duplicate identifiers, `unique: true` values, and complete non-null `uniqueGroups` tuples with HTTP 409; update/PATCH ignores the current record. Active business unique values are reusable after soft delete; identifiers remain reserved. |
| .NET solution skeleton and Core records | Supported in .NET Golden Path (8.1) | The `dotnet-clean-architecture` profile generates `global.json`, `Directory.Build.props`, `Directory.Packages.props`, a solution file and `Core.csproj` with one framework-free `sealed record` per entity; model names that C# or `ImplicitUsings` cannot use are rejected with `DOTNET` codes. Later milestones render `unique`, `uniqueGroups` and opt-in `audited` behavior. |
| .NET Core use cases, validation and unit tests (8.2) | Supported in .NET Golden Path (8.2) | Per entity, typed commands and queries, framework-free validation, gateway ports and `UnitTest.Core` tests on xunit.v3 and the Microsoft Testing Platform. Update, partial update, delete, paging, filtering, sorting, uniqueness, soft delete/restore and auditing are supported by the completed Phase 8 capabilities. |
| .NET persistence (8.3, 8.17, 8.18, 8.19) | Supported in .NET Golden Path | The default in-memory adapter and the `persistence=efcore` PostgreSQL runtime variant implement create, read, page/filter/sort, update, patch, soft delete, deleted-only queries and restore behind the Core ports. Active identifier and business uniqueness conflicts answer 409, audited entities receive server-managed read-only timestamps, and generated tests use SQLite for deterministic relational assertions while Compose/CI verifies PostgreSQL runtime behavior. |
| .NET web API entrypoint and error contract (8.4+) | Supported in .NET Golden Path | Per entity, minimal-API create/read, paged filtered sorted collection reads, full replacement and presence-based partial update, delete, deleted-only queries and restore endpoints with request/response records, presenters and the shared `ResponseStatus` contract. Validation and not-found/conflict errors are localized in `en` and `pt-BR`; health, CORS, environment-specific OpenAPI, and generated HTTP tests are included by the completed Phase 8 capabilities. |
| .NET bootstrap, operations and delivery (8.5+) | Supported in .NET Golden Path | A `Bootstrap` web host with explicit composition-root registrations, environment configuration, Development-only OpenAPI, health checks, CORS, multi-stage container packaging, version-free Compose and generated CI. The generated-project gate restores, builds, tests, boots and exercises the application over HTTP; the completed Release 3 audit also exercised EF Core Compose stacks against PostgreSQL. |
| .NET pagination and filtering (8.7) | Supported in .NET Golden Path | `GET /<entities>` with zero-based `page`, `size` (default 20, maximum 100) and repeatable `filter=<field>:<op>[:<value>]` values (12 operators allowed by attribute type, AND-ed), answering `{items,page,size,totalItems,totalPages}`; Core owns the semantic page/filter types, persistence evaluates them, and the web API parses typed values. Invalid input answers 400 without echoing values. Collection sorting composes with filtering and paging. See ADR-107. |
| .NET health checks (8.8) | Supported in .NET Golden Path | `GET /health-check/live` and `GET /health-check/ready` through framework HealthChecks, answering `200` `text/plain` `Healthy`; both are process-level and excluded from the OpenAPI description. The readiness route is also the generated container probe target. See ADR-108. |
| .NET update, patch and delete (8.10) | Supported in .NET Golden Path | `PUT /<entities>/{id}` (full replacement, `200` with the entity, the path identifier wins), `PATCH /<entities>/{id}` with presence-based Java semantics, and `DELETE /<entities>/{id}` (`204`, no body); `404` for an unknown identifier and `409` for uniqueness conflicts. Both persistence options preserve the contract. See ADR-110. |
| .NET uniqueness (8.12) | Supported in .NET Golden Path | `unique` attributes, `uniqueGroups` and identifiers are checked on create, `PUT` and `PATCH`; conflicts are Core `ConflictException` values answered as `409` with field names and never values. The in-memory adapter checks under one lock, while EF Core also renders PostgreSQL unique indexes and provider-side conflict checks. Active business values are reusable after soft delete; identifiers remain reserved. See ADR-114. |
| .NET sorting (8.11) | Supported in .NET Golden Path (8.11) | Repeatable `sort=<field>:<direction>` on `GET /<entities>`: direction `asc` or `desc` is mandatory, every attribute including the identifier is sortable, the request order is the precedence, an absent value sorts last in both directions, text compares ordinally and case-sensitively, and equal keys keep the insertion order. `400` names `sort[i]` with a catalog key and never echoes the value; totals are unchanged by a sort. See ADR-111. |
| .NET localization (8.9) | Supported in .NET Golden Path (8.9) | Client-reachable error messages in English (default) and Brazilian Portuguese, chosen by `Accept-Language` through a pure negotiation over the allowlist `en` and `pt-BR` (`q`-weights, primary-subtag collapse, never an error, the tag never echoed), from a generated C# `MessageCatalog`; every handled response carries `Content-Language`. No `.resx`, no process-wide culture, no log, success-payload or OpenAPI localization. See ADR-109. |
| .NET repository hygiene (8.13) | Supported in .NET Golden Path | Complete selections emit a model-derived README and a scoped `.gitignore`; partial selections document only the capabilities they actually contain. See ADR-116. |
| .NET environment configuration and CORS (8.14) | Supported in .NET Golden Path | Base and Development settings are generated; CORS is closed by default, supports exact origins and a validated lone wildcard, and OpenAPI is mapped only in Development. See ADR-117. |
| .NET container packaging and generated CI (8.15-8.16) | Supported in .NET Golden Path | Complete selections emit a multi-stage non-root Dockerfile, `.dockerignore`, version-free Compose and a SHA-pinned workflow that restores, builds, tests, builds the image and probes readiness with explicit NuGet Audit policy. See ADR-118 and ADR-119. |
| .NET soft delete and restore (8.18) | Supported in .NET Golden Path | Both persistence options retain tombstones, hide them from active reads, expose deleted-only by-id/page routes and restore routes, reserve identifiers, reuse active business unique values and reject restore conflicts. See ADR-121. |
| .NET auditing (8.19) | Supported in .NET Golden Path | `audited: true` adds Core `IClock` semantics, a Bootstrap `TimeProvider` adapter and read-only `createdAt`/`updatedAt` fields without exposing timestamps in requests or tombstones. See ADR-122. |
| .NET module boundary enforcement (8.20) | Supported in .NET Golden Path | A repo-side matrix covers every module selection, `memory`/`efcore` option and ordinary/audited model, checking inventories, solution projects, direct references and namespace direction. See ADR-123. |
| Security | Planned/future | Requires explicit model/profile decisions. |
| Deployment/IaC | Planned/future | Not implied by current Java Golden Path. |
| Additional languages/stacks | NestJS and .NET supported | Java, NestJS and .NET Golden Paths are supported; additional Golden Paths must preserve technology-agnostic Core/model boundaries. |

## Compatibility and non-regression rules

1. Existing Golden Paths must remain compatible unless an approved milestone explicitly changes them.
2. No capability is inferred merely from a library appearing in a reference project.
3. No capability may force undeclared domain intent into templates.
4. Physical module boundaries remain explicit and inward-facing.
5. Technology options remain outside the technology-agnostic Core model.
6. Every implemented capability requires tests and, where output changes, golden updates.
