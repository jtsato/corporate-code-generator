# .NET Parity Gap Plan

> **Status:** closed after milestone 8.20. This plan did not approve implementation; each sequenced milestone was executed with its own ADR, Golden coverage and the quality gates of [ADR-010](../adr/ADR-010-golden-tests.md) and [Quality Gates](QUALITY-GATES.md). Milestone numbers 8.7 and later were a sequence rather than a commitment, as [ADR-101](../adr/ADR-101-dotnet-as-third-golden-path.md) says.

## Purpose

This document turns the remaining .NET Golden Path parity gap into a sequenced set of Phase 8
milestones. It is the .NET counterpart of the [NestJS Parity Gap Plan](NESTJS-PARITY-GAP-PLAN.md)
and of the [Wallet Reference Gap Plan](WALLET-REFERENCE-GAP-PLAN.md), which performed the same job
for the NestJS and Java Golden Paths.

It records the foundation findings, the gap inventory, the structural decisions each gap forces and
the milestone sequence. It does not record measured artifact counts. Those belong in
[Current State](CURRENT-STATE.md). It also does not decide anything an ADR must decide; each
milestone carries its own ADR.

## Baseline and what this plan is not

The baseline is the `dotnet-clean-architecture` profile as it stood after milestone 8.5. The
completed Phase 8 sequence now generates a framework-free Core with typed commands and queries,
selectable in-memory or EF Core persistence, full CRUD, paging, filtering, sorting, soft delete,
restore, auditing, localization, CORS, container packaging, generated CI and module-boundary
guardrails. A generated-project gate restores, builds, tests and boots the generated service and
calls it over HTTP. Current measurements are in [Current State](CURRENT-STATE.md#milestone-821-validation).

What this plan is not: a claim that the three Golden Paths should converge on identical artifacts,
or an ADR. Anything that needs a decision is listed under
[Structural decisions](#structural-decisions-required) and left to the milestone that executes it.
Only the open decisions of ADR-101 that are still unsettled are carried here; the rest are settled
and are not reopened. See the
[ADR-101 traceability table](../adr/ADR-101-dotnet-as-third-golden-path.md#open-decision-traceability).

## Sources of parity

Three sources define "parity" here, and they disagree:

1. **The Java multimodule Golden Path**, which is the widest. It has relational persistence, soft
   delete, restore, auditing, CORS, environment profiles, repository hygiene, container packaging,
   generated CI, a locale policy and an architecture guardrail.
2. **The NestJS Golden Path**, which has pagination, filtering, sorting, full CRUD, health checks,
   package-backed localization, uniqueness, and then the same group of operational capabilities as
   Java through milestone 7.28.
3. **The four hand-written .NET reference services**, analysed in the
   [.NET Reference Architecture](../target-architecture/DOTNET-REFERENCE-ARCHITECTURE.md):
   `fms-transaction-api-netcore` (PostgreSQL through Dapper), `fms-balance-api-netcore` (MongoDB, no
   domain content), `properties-api-netcore` (MongoDB, get and search with filtering, sorting and
   paging) and `querystring-composer-api-netcore` (MongoDB and an outbound HTTP client).

The disagreement is the main thing this plan has to be explicit about. The references do have
health checks at `/health-check/live` and `/health-check/ready`, CORS from `Cors:AllowedOrigins`,
`Accept-Language` localization through `.resx` resources, a `Dockerfile` with a compose file, CI
workflows, and paging types in `Core/Commons/Paging`. They do **not** have soft delete or restore,
update or delete endpoints in the domains they implement, a tested identifier-conflict contract, or
an architecture-test suite: layering is enforced by project references alone. Where the Java and
NestJS Golden Paths are ahead, the references are not a source for the capability.

So parity means comparable *capabilities* and a comparable *REST contract*, not mirrored file
layouts. Closing the gap goes beyond the references toward the Java capability set, and every
such departure is called out below as a structural decision rather than presented as an obvious
gap. The twelve reference defects that [ADR-101 D7](../adr/ADR-101-dotnet-as-third-golden-path.md)
adopted as non-goals are not reopened by anything here.

## Foundation findings

These are observations about what milestones 8.1 through 8.5 already generate. They are recorded so
that the milestone that owns each one cannot lose it.

**F1 - a duplicate identifier answers 500 (closed by milestone 8.12, [ADR-114](../adr/ADR-114-dotnet-uniqueness.md)).** `POST` of an entity whose identifier already exists
fails with an internal server error instead of a conflict. The evidence is in the goldens:

- `tests/golden/dotnet-clean-architecture/infra-persistence/src/main/Infra.Persistence/Domains/Wallets/Repositories/WalletRepository.cs`
  throws `InvalidOperationException("Wallet already exists.")` when `TryAdd` fails.
- `tests/golden/dotnet-clean-architecture/web-api/src/main/EntryPoint.WebApi/Commons/Exceptions/WebApiExceptionHandler.cs`
  maps only `ValidationException`, `NotFoundException` and `BadHttpRequestException`; every other
  exception becomes a 500.
- The Core exception directory (`tests/golden/dotnet-clean-architecture/core/src/main/Core/Commons/Exceptions/`)
  holds `CoreException`, `FieldViolation`, `NotFoundException` and `ValidationException` only.
- The 8.5 generated-project smoke pins the 500, as recorded in
  [Current State](CURRENT-STATE.md#milestone-85-validation).

The NestJS Golden Path has `ConflictException`
(`tests/golden/nestjs-clean-architecture/core/src/core/exceptions/conflict.exception.ts`) and a
filter that maps it
(`tests/golden/nestjs-clean-architecture/web-api/src/web-api/commons/filters/conflict.exception.filter.ts`);
Java has the same concept
(`tests/golden/java-spring-clean-multimodule/core/core/src/main/java/io/github/jtsato/walletservice/core/common/exception/ConflictException.java`,
roadmap milestone 6.22). One hand-written reference also declares a `UniqueConstraintException`
that its exception handler routes to a status. It is a missing contract rather than a regression.
It is assigned to milestone 8.12, not fixed here, and 8.12 is not split. That milestone adds a
`ConflictException`, maps it to 409 in the existing `ResponseStatus` contract, and updates the
pinned smoke assertion.

**K1 - OpenAPI and `AllowedHosts` are served in every environment.** `Bootstrap/Program.cs` calls
`AddOpenApi` and `MapOpenApi` unconditionally, and `appsettings.json` sets `AllowedHosts` to `*`
(`tests/golden/dotnet-clean-architecture/bootstrap/src/main/Bootstrap/Program.cs` and
`.../appsettings.json`). The Java path disables Swagger UI in production by default and the
references enable Swagger only in `Development` and `Staging`. Owner: milestone 8.14, which makes
the OpenAPI document environment-conditional.

**K2 - package, runtime and SDK patch skew.** The pinned packages, the local runtime and the SDK
installed by CI sit on different patch versions. This is a maintenance watch item, not a gap, and
no milestone owns it. The measured versions are in [Current State](CURRENT-STATE.md).

## Gap inventory

Each row records what the .NET Golden Path does today, the Java and NestJS precedents, what the
reference services do, and the milestone that closes it. Milestone numbers refer to the
[Roadmap](../../ROADMAP.md).

| # | Gap | .NET today | Java precedent | NestJS precedent | .NET references | Maps to |
| --- | --- | --- | --- | --- | --- | --- |
| X1 | Paging and filtering | Closed by milestone 8.7 ([ADR-107](../adr/ADR-107-dotnet-pagination-and-filtering.md)): `GET /<entities>` with `page`, `size` and `filter`, paging and filter types in Core | 6.7 to 6.18 / [ADR-029](../adr/ADR-029-core-paging-common-model.md), [ADR-033](../adr/ADR-033-core-filter-common.md), [ADR-040](../adr/ADR-040-rest-filtered-paging-runtime-integration.md) | 7.12 / [ADR-077](../adr/ADR-077-nestjs-pagination-and-filter-foundation.md) | Present: `Core/Commons/Paging` in all four; search in `properties-api-netcore` | 8.7 |
| X2 | Health checks | Closed by milestone 8.8 ([ADR-108](../adr/ADR-108-dotnet-health-checks.md)): `GET /health-check/live` and `/health-check/ready` through the framework HealthChecks, plain-text `Healthy` body | Actuator dependency (`tests/golden/java-spring-clean-multimodule/build/configuration/pom.xml`) | 7.13 / [ADR-078](../adr/ADR-078-nestjs-health-checks.md); `web-api/src/web-api/health/health.controller.ts` serves `/health-check/live` and `/health-check/ready` | Present: both paths mapped in `properties-api-netcore` `Program.cs` | 8.8 |
| X3 | Localization | Closed by milestone 8.9 ([ADR-109](../adr/ADR-109-dotnet-localization.md)): a generated C# `MessageCatalog` (`en`, `pt-BR`) and a pure `LocaleNegotiation`, applied by the exception handler to the keys `FieldViolation` already carried | 6.3 / [ADR-025](../adr/ADR-025-standard-rest-error-contract-and-i18n-foundation.md), 6.46 / [ADR-067](../adr/ADR-067-generated-i18n-policy-completion.md) | 7.14 / [ADR-079](../adr/ADR-079-nestjs-basic-i18n-error-messages.md), 7.19 / [ADR-084](../adr/ADR-084-nestjs-package-i18n-and-in-memory-uniqueness.md), 7.23 / [ADR-088](../adr/ADR-088-nestjs-locale-negotiation-policy.md) | Present: `Resources/Messages.resx` and an `Accept-Language` filter in all four, with a process-wide culture defect rejected by ADR-101 D7 | 8.9 |
| X4 | Update and delete CRUD | Closed by milestone 8.10 ([ADR-110](../adr/ADR-110-dotnet-crud.md)): `PUT`, `PATCH` (Java semantics) and `DELETE` on `/<entities>/{id}` | 6.26 to 6.31 / [ADR-047](../adr/ADR-047-update-runtime-integration.md), [ADR-049](../adr/ADR-049-delete-runtime-integration.md), [ADR-051](../adr/ADR-051-rest-patch-integration.md) | 7.17 / [ADR-082](../adr/ADR-082-nestjs-crud-integration.md) | Absent in the implemented domains of `fms-transaction-api-netcore` and `properties-api-netcore`; `querystring-composer-api-netcore` has only an add-item update | 8.10 |
| X5 | Sorting | Closed by milestone 8.11 ([ADR-111](../adr/ADR-111-dotnet-sorting.md)): repeatable `sort=<field>:<direction>` on the collection read | 6.19 / [ADR-041](../adr/ADR-041-rest-sorting-runtime-integration.md) | 7.18 / [ADR-083](../adr/ADR-083-nestjs-sorting.md) | Present and tested in the MongoDB references; not verified for Dapper | 8.11 |
| X6 | Uniqueness and identifier conflict | Closed by milestone 8.12 ([ADR-114](../adr/ADR-114-dotnet-uniqueness.md)): `unique` and `uniqueGroups` rendered, and `ConflictException` answered as `409` with the conflicting field names | 6.22 / [ADR-044](../adr/ADR-044-create-conflict-runtime-integration.md), 6.32 / [ADR-052](../adr/ADR-052-soft-delete-active-uniqueness.md), 6.34 / [ADR-054](../adr/ADR-054-composite-unique-groups.md) | 7.19 / ADR-084 | A `UniqueConstraintException` type routed by the exception handler in `fms-transaction-api-netcore`; no uniqueness checks beyond it | 8.12 |
| X7 | Repository hygiene and README | Closed by milestone 8.13 ([ADR-116](../adr/ADR-116-dotnet-generated-repository-hygiene.md)): scoped model-derived README and tightened `.gitignore` rules | 6.37 / [ADR-058](../adr/ADR-058-generated-repository-hygiene.md) | 7.20 / [ADR-085](../adr/ADR-085-nestjs-generated-repository-hygiene.md) | README present in all four | 8.13 |
| X8 | Environment configuration and CORS | Closed by milestone 8.14 ([ADR-117](../adr/ADR-117-dotnet-environment-configuration-and-cors.md)): base and Development settings, closed-by-default configuration-driven CORS, and Development-only OpenAPI mapping | 6.4 / [ADR-026](../adr/ADR-026-configuration-profiles-and-cors-policy.md) | 7.22 / [ADR-087](../adr/ADR-087-nestjs-environment-configuration-and-cors.md) | CORS present: `AddCors` and `UseCors` in `Program.cs` of three services, from `Cors:AllowedOrigins` | 8.14 |
| X9 | Container packaging | Closed by milestone 8.15 ([ADR-118](../adr/ADR-118-dotnet-container-packaging.md)): multi-stage Dockerfile, `.dockerignore`, Compose, normalized image name, non-root runtime and `/health-check/ready` probe | 6.45 / [ADR-066](../adr/ADR-066-generated-docker-capability.md) | 7.24 / [ADR-090](../adr/ADR-090-nestjs-container-packaging.md) | `Dockerfile` and `docker-compose.yml` in all four; multi-stage, non-root | 8.15 |
| X10 | Generated CI | Closed by milestone 8.16 ([ADR-119](../adr/ADR-119-dotnet-generated-continuous-integration.md)): complete selections receive a SHA-pinned workflow that restores, builds, tests, builds the image and probes readiness; NuGet Audit is explicit and high/critical advisories block CI | 6.10 / [ADR-032](../adr/ADR-032-generated-java-ci-pipeline.md), 6.44 / [ADR-065](../adr/ADR-065-generated-ci-hardening.md) | 7.25 / [ADR-091](../adr/ADR-091-nestjs-generated-continuous-integration.md) | `continuous-integration.yml` in all four, plus Sonar and Stryker.NET workflows that are the author's own tooling | 8.16 |
| X11 | Relational persistence | Closed by milestone 8.17 ([ADR-120](../adr/ADR-120-dotnet-relational-persistence.md)): `persistence=efcore` generates EF Core/Npgsql PostgreSQL persistence, SQLite in-memory tests and a healthy PostgreSQL Compose dependency; `memory` remains the default | [ADR-016](../adr/ADR-016-spring-data-repository-foundation.md), 6.36 / [ADR-056](../adr/ADR-056-default-runtime-datasource.md) | 7.26 / [ADR-092](../adr/ADR-092-nestjs-orm-persistence-foundation.md) | Dapper over Npgsql in `fms-transaction-api-netcore`; MongoDB in the other three | 8.17 |
| X12 | Soft delete and restore | Closed by milestone 8.18 ([ADR-121](../adr/ADR-121-dotnet-soft-delete-and-restore.md)): unconditional tombstones, active-row filtering, deleted-only queries and restore under both persistence options; identifiers stay reserved and active business unique values are reusable | 6.32 / ADR-052, 6.33 / [ADR-053](../adr/ADR-053-restore-include-deleted-queries.md) | 7.27 / [ADR-093](../adr/ADR-093-nestjs-soft-delete-and-restore.md) | Absent | 8.18 |
| X13 | Auditing | Closed by milestone 8.19 ([ADR-122](../adr/ADR-122-dotnet-auditing.md)): opt-in `audited` entities, Core `IClock`, Bootstrap `TimeProvider` adapter, deterministic timestamps and read-only REST exposure | 6.35 / [ADR-055](../adr/ADR-055-auditing-created-updated-at.md) | 7.28 / [ADR-094](../adr/ADR-094-nestjs-auditing.md) | A clock port, per the reference analysis | 8.19 |
| X14 | Module boundary enforcement | Closed by milestone 8.20 ([ADR-123](../adr/ADR-123-dotnet-module-boundary-gate.md)): repo-side selection, project-reference and namespace/import gate over memory/EF Core and ordinary/audited output; native build smoke remains the compiler proof | 6.2 / [ADR-024](../adr/ADR-024-archunit-as-default-architecture-guardrail.md), 6.47 / [ADR-068](../adr/ADR-068-generated-archunit-suite-split.md) | 7.21 / [ADR-086](../adr/ADR-086-nestjs-module-boundary-validation.md) | Project references only; no generated architecture suite | 8.20 |

The per-project claims in the .NET references column were checked by listing the four reference
projects and reading their C# sources during this audit; their configuration and secrets files were
not opened. Claims that could not be checked that way are cited through the
[.NET reference architecture](../target-architecture/DOTNET-REFERENCE-ARCHITECTURE.md).

On X14, the foundation already covered more than the original row suggested. A project reference that
is not declared is a compile error, and `smoke:build:dotnet` builds every module selection. Milestone
8.20 closes the remaining generator-side gap with a matrix gate that:

* generates every declared module selection for `memory` and `efcore`, and for ordinary and audited
  models;
* checks the selected project set, complete-profile solution project set and direct references; and
* checks production namespace/import direction, including the EF-specific allowance and the Core/
  Bootstrap `TimeProvider` boundary.

The gate is proven non-vacuous by temporary Web API to Infra.Persistence project-reference and
namespace-import mutations, plus a non-EF `Microsoft.Extensions` import in EF Core persistence.
The generator side already had tests for the two properties worth keeping:
`tests/smoke/dotnet-clean-architecture.smoke.test.ts` asserts that `EntryPoint.WebApi` references
only the shared framework and Core and never `Infra.Persistence`, and that only `Bootstrap`
references `Infra.Persistence`; and `packages/adapter-dotnet/tests/DotNetArtifactProducers.test.ts` pins the package references per project. What
8.20 decides is that this repo-side coverage is sufficient for the current .NET module graph; the
generated solution does not carry an architecture-test project (decision XD8).

## Already at or ahead of the references

These are not gaps. Several are stronger than anything the references do, which is why 8.7 onward
should not "fix" them toward the references.

- Typed commands and queries instead of raw strings.
- A framework-free Core. The references' Core depends on FluentValidation and a JSON-schema package.
- A non-echoing `ResponseStatus` contract: field errors never repeat the rejected value, where the
  references' error field carries it (ADR-101 D7).
- Central Package Management and a pinned SDK with `latestPatch` roll-forward, where the references
  disagree on the SDK and let it float.
- The `.slnx` solution format and nullable reference types with warnings as errors.
- Deterministic output.
- A gate that restores, builds, tests and runs the generated application over HTTP.
- An OpenAPI document generated from the built-in ASP.NET Core support rather than a third-party
  generator (see K1 for its exposure).

## Structural decisions required

Recommendations are stated so they can be approved or overridden as a set. They follow the
project's conservative-baseline discipline: prefer no new generated dependency, and prefer
mirroring an existing Java or NestJS contract over inventing a fourth. IDs are prefixed `XD` so
that they cannot collide with the gap rows `X1` to `X14`.

| ID | Question | .NET today | Recommendation | ADR-101 traceability |
| --- | --- | --- | --- | --- |
| XD1 | Persistence technology | Closed by 8.17 ([ADR-120](../adr/ADR-120-dotnet-relational-persistence.md)) | EF Core preserves the persistence-model/mapper seam, uses asynchronous parameterized LINQ and keeps technology-specific code in `Infra.Persistence`; Dapper is not adopted | Open decisions 1 and the remainder of 4; D8 |
| XD2 | Database engine and test strategy | Closed by 8.17 ([ADR-120](../adr/ADR-120-dotnet-relational-persistence.md)) | PostgreSQL is the runtime database; generated tests use an explicitly opened SQLite in-memory connection; Docker/Testcontainers runtime verification remains a separate environment-gated check | Open decision 17 |
| XD3 | Schema management | Closed by 8.17 ([ADR-120](../adr/ADR-120-dotnet-relational-persistence.md)) | No migrations, EF design package or `dotnet ef` workflow is generated; production schema ownership is external and Development/test setup may use `EnsureCreatedAsync` | Open decision 2 |
| XD4 | Localization resources | `FieldViolation` key plus default message | Decided and implemented by 8.9 ([ADR-109](../adr/ADR-109-dotnet-localization.md)): a generated C# catalog, neither `.resx` nor JSON. The references' design-time `ResXFileCodeGenerator` accessor is not reproducible by `dotnet build` and is not reusable as written. The negotiation policy follows NestJS 7.23: explicit default, allowlist, `q`-weights, unsupported tags fall back instead of erroring. | None (closes open decision 10) |
| XD5 | Health checks | None (decided and implemented by 8.8, [ADR-108](../adr/ADR-108-dotnet-health-checks.md)) | ASP.NET Core HealthChecks at `/health-check/live` and `/health-check/ready`, the paths NestJS generates and the references use. The 8.15 container probe targets the ready path. | None |
| XD6 | Identifier-conflict contract | Decided and implemented by 8.12 ([ADR-114](../adr/ADR-114-dotnet-uniqueness.md)); was a 500 (F1) | `ConflictException` in Core, mapped to 409 in the existing `ResponseStatus` contract, never echoing the identifier value. | None |
| XD7 | Clock | Closed by milestone 8.19 ([ADR-122](../adr/ADR-122-dotnet-auditing.md)) | Core owns `IClock`; Bootstrap adapts BCL `TimeProvider` and registers `TimeProvider.System`; the port is emitted and injected only for audited entities. | Open decision 19 |
| XD8 | Architecture tests | Closed by 8.20 ([ADR-123](../adr/ADR-123-dotnet-module-boundary-gate.md)) | Repo-side selection/reference/import assertions plus compiler enforcement; no generated architecture-test project. Revisit only if the profile gains sublayers within a project or consumer-side post-generation enforcement becomes a requirement. | Open decision 18 |
| XD9 | Mutation testing and coverage gates | None | **Not adopted.** Stryker.NET and a coverage threshold are the references' own authoring choices, not requirements for generated output, as the NestJS plan concluded. | None |

## Proposed milestones

The numbers, titles and order are the ones already in the [Roadmap](../../ROADMAP.md) and
[ADR-101](../adr/ADR-101-dotnet-as-third-golden-path.md). The audit kept the order. Each follows
the existing workflow: ADR, producer and template change, Golden update, unit tests, and the smoke
gate that matches the capability.

| ID | Title | Scope | Depends on |
| --- | --- | --- | --- |
| 8.7 | Pagination and Filtering (Done, [ADR-107](../adr/ADR-107-dotnet-pagination-and-filtering.md)) | Paging and filter types in Core, a collection read use case and endpoint, and an in-memory implementation behind the existing gateway ports (X1) | 8.6 |
| 8.8 | Health Checks (Done, [ADR-108](../adr/ADR-108-dotnet-health-checks.md)) | ASP.NET Core HealthChecks at `/health-check/live` and `/health-check/ready` in the host, per XD5 (X2) | 8.6 |
| 8.9 | Localization (Done, [ADR-109](../adr/ADR-109-dotnet-localization.md)) | Localized validation and error messages from a generated catalog, plus the negotiation policy, per XD4 (X3) | 8.6 |
| 8.10 | CRUD (Done, [ADR-110](../adr/ADR-110-dotnet-crud.md)) | Update and delete use cases and endpoints, and a partial-update decision against the Java PATCH contract (X4) | 8.7 |
| 8.11 | Sorting (Done, [ADR-111](../adr/ADR-111-dotnet-sorting.md)) | Collection sorting composed with filtering and paging (X5) | 8.7 |
| 8.12 | Uniqueness (Done, [ADR-114](../adr/ADR-114-dotnet-uniqueness.md)) | Rendering `unique` and `uniqueGroups`; the identifier conflict of F1 as `ConflictException` mapped to 409 (XD6), including the update of the pinned 8.5 smoke assertion (X6) | 8.10 |
| 8.13 | Repository Hygiene (Done, [ADR-116](../adr/ADR-116-dotnet-generated-repository-hygiene.md)) | A generated, selection-scoped README and tightened ignore rules (X7) | 8.6 |
| 8.14 | Environment Configuration and CORS (Done, [ADR-117](../adr/ADR-117-dotnet-environment-configuration-and-cors.md)) | Base and Development settings, CORS with no registration/middleware for an empty allowlist, explicit-origin and lone-wildcard support, and Development-only OpenAPI mapping (X8) | 8.5 |
| 8.15 | Container Packaging (Done, [ADR-118](../adr/ADR-118-dotnet-container-packaging.md)) | Multi-stage `Dockerfile`, `.dockerignore` and a compose file whose probe targets `/health-check/ready` (X9) | 8.8, 8.14 |
| 8.16 | Generated CI (Done, [ADR-119](../adr/ADR-119-dotnet-generated-continuous-integration.md)) | A generated workflow with SHA-pinned actions, complete-solution build/test and real container readiness verification; explicit transitive NuGet Audit with high/critical and audit-source failures blocking CI (X10, open decision 15) | 8.13 |
| 8.17 | Relational Persistence (Done, [ADR-120](../adr/ADR-120-dotnet-relational-persistence.md)) | A `persistence` profile option beside the in-memory adapter; EF Core/Npgsql PostgreSQL runtime, SQLite in-memory tests, healthy Compose dependency and external schema management close XD1, XD2 and XD3 (X11) | 8.14, 8.15 |
| 8.18 | Soft Delete (Done, [ADR-121](../adr/ADR-121-dotnet-soft-delete-and-restore.md)) | Tombstones, active-row filtering, deleted-only queries and restore, mirroring the Java contract (X12) | 8.17 |
| 8.19 | Auditing (Done, [ADR-122](../adr/ADR-122-dotnet-auditing.md)) | `audited` entities with creation and update timestamps from the Core clock port and Bootstrap `TimeProvider` adapter, per XD7 (X13) | 8.17 |
| 8.20 | Module Boundary Gate (Done, [ADR-123](../adr/ADR-123-dotnet-module-boundary-gate.md)) | Repo-side selection, project-reference and namespace/import gate for ordinary/audited output and both persistence options; resolves XD8 without generating an architecture-test project (X14) | 8.17 |

Sequencing rationale: 8.7 to 8.9 and 8.13 depend on nothing but this plan and each closes a gap
without new runtime infrastructure. 8.10 and 8.11 extend the collection read of 8.7. 8.12 follows
8.10 so that the conflict contract covers update as well as create. 8.15 waits for 8.8 because the
container probe needs a ready endpoint, and for 8.14 because a container needs environment
configuration. Relational persistence comes after both, so a database can be provisioned by
compose before the data-access technology needs one, and soft delete and auditing come after it
for the reason the NestJS plan gave: faking them against the in-memory adapter would be rewritten
when the real adapter arrives. 8.20 is last because it audits the module graph that everything
before it extends.

## Explicitly not adopted

Carried forward from ADR-101 and the reference analysis and reaffirmed here: the references'
Stryker.NET setup, Sonar quality gate and C4 diagram workflows are that author's tooling, not
requirements for generated output (XD9). The service locator over the container, the process-wide
culture, SQL built from input, the `Serializable` default unit of work and the rejected-value echo
are defects, not precedents (ADR-101 D7).

## Deferred beyond this plan

Correlation-id propagation, HTTP request logging, response compression, Stryker.NET mutation
testing, Testcontainers for the .NET stack (the Java analogue is 6.49), a generated coverage
threshold gate (Java 6.51), authentication and authorization, optimistic locking, ETag and
conditional requests, additional databases, and relationships other than `many-to-one`, which
milestones 8.22 to 8.26 deliver ([ADR-134](../adr/ADR-134-dotnet-relationship-naming-and-mapping.md),
[ADR-135](../adr/ADR-135-dotnet-relationship-rules.md)). Each remains future optional work until
scheduled as its own milestone.

## Validation policy

Per the [Quality Gates](QUALITY-GATES.md) change-type matrix, every milestone here that changes
generated C# output validates with typecheck, build, golden tests, `npm test`, the per-selection
`npm run smoke:build:dotnet`, `npm run smoke:dotnet` and, whenever generated build or runtime
behavior changes, `CODEGEN_REQUIRE_DOTNET_SMOKE=true npm run smoke:generated-project:dotnet`, which
restores, builds, tests and boots the generated service. Golden coverage ships with the milestone
that changes artifacts and is never deferred, as ADR-010 requires; goldens are derived from fresh
built-CLI output, never edited by hand. Each milestone also carries its own ADR.
