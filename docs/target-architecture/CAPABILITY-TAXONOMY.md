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
- attribute-level active uniqueness.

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
- auditing;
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
| NestJS package-backed i18n | Supported in NestJS Golden Path | Generated `nestjs-i18n` 10.6.0 JSON catalogs use `AcceptLanguageResolver`, English fallback, and Portuguese selection for language tags beginning with `pt`; Core retains only a framework-free i18n contract. |
| NestJS generated e2e tests | Supported in NestJS Golden Path | Generated Jest/Supertest tests boot the application and cover the generated HTTP contracts. |
| NestJS CRUD | Supported in NestJS Golden Path | Generated Core, in-memory persistence, web-api, and bootstrap artifacts provide create, read, full replacement PUT, presence-based PATCH, and physical DELETE. The authorized command `$env:CODEGEN_REQUIRE_NPM_SMOKE='true'; npm run smoke:generated-project:nestjs` passed with 1 file and 3 tests, including generated dependencies installed and generated build/Jest/e2e/HTTP CRUD checks. |
| NestJS sorting | Supported at current generated-profile level; final gates passed | Collection endpoints accept repeatable `sort=<property>:<direction>` values with exact lowercase `asc`/`desc`, generated property allowlists, stable deterministic ordering, and the existing structured HTTP 400 contract for invalid values. This milestone does not add database/ORM ordering, nested or joined fields, computed fields, configurable null ordering, case-insensitive ordering, a default sort, a schema/profile option, or Java changes. |
| NestJS soft delete and restore | Planned/future | Current DELETE physically removes the in-memory record; tombstone and restore semantics are not generated. |
| NestJS ORM/database persistence | Planned/future | The current persistence adapter is in memory. |
| NestJS uniqueness | Supported in NestJS Golden Path | In-memory persistence rejects duplicate identifiers, `unique: true` values, and complete non-null `uniqueGroups` tuples with HTTP 409; update/PATCH ignores the current record. Soft-delete reuse is not implied because NestJS DELETE remains physical. |
| .NET solution skeleton and Core records | Supported in .NET Golden Path (8.1) | The `dotnet-clean-architecture` profile generates `global.json`, `Directory.Build.props`, `Directory.Packages.props`, a solution file and `Core.csproj` with one framework-free `sealed record` per entity; model names that C# or `ImplicitUsings` cannot use are rejected with `DOTNET` codes. `unique`, `uniqueGroups` and `audited` are accepted and not yet rendered. |
| .NET Core use cases, validation and unit tests (8.2) | Supported in .NET Golden Path (8.2) | Per entity, create and get-by-id use cases with typed commands and queries, presence validation that throws one `ValidationException`, `NotFoundException`, gateway ports and `UnitTest.Core` tests on xunit.v3 and the Microsoft Testing Platform. Update, delete, paging, filtering and uniqueness are not generated. |
| .NET in-memory persistence (8.3) | Supported in .NET Golden Path (8.3) | Per entity, a persistence record, mapper, thread-safe in-memory repository and providers implementing the create and get-by-id gateways in `Infra.Persistence`, with `IntegrationTest.Infra.Persistence` tests. A duplicate identifier is rejected with an `InvalidOperationException`; no database, uniqueness, update, delete or dependency-injection registration is generated. |
| .NET web API entrypoint and error contract (8.4) | Supported in .NET Golden Path (8.4) | Per entity, minimal-API create (`POST /<entities>`, 201 with a `Location`) and get-by-id (`GET /<entities>/{id}`) endpoints with request and response records and a presenter in `EntryPoint.WebApi`, a shared `ResponseStatus` error body mapped by an exception handler (400, 404, 500; a value is never echoed), and `IntegrationTest.EntryPoint.WebApi` tests on an in-memory test server. No host, registration code, OpenAPI document, update, delete, paging, filtering, `409` or uniqueness is generated. |
| .NET bootstrap wiring and generated-project gate (8.5) | Supported in .NET Golden Path (8.5) | A `Bootstrap` web host (`Microsoft.NET.Sdk.Web`, explicit `Program`, `appsettings.json`) with singleton registrations of the repository, providers and use cases, the web API hosting contract generated once as `WebApiRegistrations`, and an OpenAPI document at `/openapi/v1.json`, tested by `IntegrationTest.Bootstrap`; the `smoke:generated-project:dotnet` gate restores, builds, tests and boots the application. Environment configuration, CORS, update, delete, sorting, uniqueness, containers and generated CI are not generated. | Paging and filtering arrive in 8.7.
| .NET pagination and filtering (8.7) | Supported in .NET Golden Path (8.7) | `GET /<entities>` with zero-based `page`, `size` (default 20, maximum 100) and repeatable `filter=<field>:<op>[:<value>]` values (12 operators allowed by attribute type, AND-ed), answering `{items,page,size,totalItems,totalPages}` in insertion order; Core owns `PageRequest`, `PageResult` and the filter types, the in-memory repository the page, and the web API the typed value parsing. Invalid input answers 400 without echoing values. Sorting is not generated (8.11). See ADR-107. |
| .NET health checks (8.8) | Supported in .NET Golden Path (8.8) | `GET /health-check/live` and `GET /health-check/ready` through the framework HealthChecks, answering `200` `text/plain` `Healthy`; both are process-level (readiness checks no dependency) and are excluded from the OpenAPI description. No real check, tag or JSON body is generated (8.17). See ADR-108. |
| .NET update, patch and delete (8.10) | Supported in .NET Golden Path (8.10) | `PUT /<entities>/{id}` (full replacement, `200` with the entity, the path identifier wins), `PATCH /<entities>/{id}` with the Java semantics (absent unchanged, `null` clears an optional attribute, `null` or blank on a required attribute and an empty patch answer `400`) and `DELETE /<entities>/{id}` (`204`, no body); `404` for an unknown identifier on all three; the in-memory replace keeps the page position. No `409` before milestone 8.12. See ADR-110. |
| .NET uniqueness (8.12) | Supported in .NET Golden Path (8.12) | `unique` attributes and `uniqueGroups` checked by the in-memory repository, with the identifier, on create, `PUT` and `PATCH` under one lock: a conflict is a Core `ConflictException` answered as `409` with the conflicting field names and never a value, an absent value never conflicts, and an entity keeps its own values on update. Two catalog keys in `en` and `pt-BR`. Soft-delete semantics belong to 8.18, database constraints to 8.17. See ADR-114. |
| .NET sorting (8.11) | Supported in .NET Golden Path (8.11) | Repeatable `sort=<field>:<direction>` on `GET /<entities>`: direction `asc` or `desc` is mandatory, every attribute including the identifier is sortable, the request order is the precedence, an absent value sorts last in both directions, text compares ordinally and case-sensitively, and equal keys keep the insertion order. `400` names `sort[i]` with a catalog key and never echoes the value; totals are unchanged by a sort. See ADR-111. |
| .NET localization (8.9) | Supported in .NET Golden Path (8.9) | Client-reachable error messages in English (default) and Brazilian Portuguese, chosen by `Accept-Language` through a pure negotiation over the allowlist `en` and `pt-BR` (`q`-weights, primary-subtag collapse, never an error, the tag never echoed), from a generated C# `MessageCatalog`; every handled response carries `Content-Language`. No `.resx`, no process-wide culture, no log, success-payload or OpenAPI localization. See ADR-109. |
| Security | Planned/future | Requires explicit model/profile decisions. |
| Deployment/IaC | Planned/future | Not implied by current Java Golden Path. |
| Additional languages/stacks | NestJS supported; .NET Core use cases, unit tests, in-memory persistence and a REST entrypoint library (8.4) and a runnable bootstrap host (8.5); others planned/future | Additional Golden Paths must preserve technology-agnostic Core/model boundaries. |

## Compatibility and non-regression rules

1. Existing Golden Paths must remain compatible unless an approved milestone explicitly changes them.
2. No capability is inferred merely from a library appearing in a reference project.
3. No capability may force undeclared domain intent into templates.
4. Physical module boundaries remain explicit and inward-facing.
5. Technology options remain outside the technology-agnostic Core model.
6. Every implemented capability requires tests and, where output changes, golden updates.
