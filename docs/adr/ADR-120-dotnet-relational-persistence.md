# ADR-120 - .NET Relational Persistence

## Status

Accepted - Milestone 8.17.

## Context

The .NET Golden Path currently has an in-memory repository behind the Core
gateway ports. Milestone 8.17 adds relational persistence without changing the
Core, IR, gateway contracts or the default generated application. The existing
`memory` output must remain runnable without PostgreSQL, Docker or a database.

## Decision

### Persistence option

The `dotnet-clean-architecture` profile declares one technology option:

```yaml
options:
  - id: persistence
    values: [memory, efcore]
    default: memory
```

The option is resolved by the existing Core `OptionResolver`. The .NET adapter
reads only the resolved value through a strict helper; it never supplies a
fallback. An absent option in a manually constructed request is an error.

The absent invocation, `--option persistence=memory`, and the approved 8.16
golden output are byte-identical. `efcore` is a variant inside the existing
`infra-persistence` capability, not a new profile or module.

### Data access and runtime database

The `efcore` variant uses Entity Framework Core with Npgsql and PostgreSQL at
runtime. The generated `DbContext` is registered as scoped with
`AddDbContext`. Repositories and providers that depend on it are scoped or
transient; no singleton registration captures a scoped service. The generated
application does not use `BuildServiceProvider` to bypass the composition root.

All gateway operations remain asynchronous and accept the caller's
`CancellationToken`: create, get-by-id, page/filter/sort, update, patch, delete
and uniqueness checks. Queries use LINQ expression trees and EF parameters;
input never becomes concatenated SQL. The generated code contains no `.Result`,
`.Wait()` or `IsolationLevel.Serializable` default.

The mapper and Core-facing provider contract remain technology-neutral. EF
specific entities, DbContext configuration and repositories stay in
`Infra.Persistence`.

### Test database

Generated persistence tests use SQLite in-memory with an explicitly opened
connection held for the lifetime of the test fixture. The SQLite provider is a
test dependency only. Tests create an isolated database schema with
`EnsureCreatedAsync` and dispose the connection after the fixture completes.

The test suite includes composition tests proving that the DbContext is scoped
and that no singleton depends on it.

### Schema management

This milestone generates no migrations. It generates no `Migrations` folder,
`Migrate` call, `dotnet ef` command, EF design package or migration workflow.
Production schema management is external to the generated application.

`EnsureCreatedAsync` is permitted only in explicit Development/test setup. It is
never invoked by the production configuration. The generated local Compose
stack runs Development configuration and may create its empty local schema.

### Model mapping and dialect policy

The adapter emits explicit EF configuration for:

* `Guid` identifiers and UUID columns;
* required and nullable properties;
* `unique` attributes;
* `uniqueGroups` as composite unique indexes.

The semantic model remains unchanged. Any SQLite/PostgreSQL differences are
handled by an explicit generated allowlist and tests. No provider-specific
behavior is hidden in Core or templates.

### Configuration and Compose

The `efcore` variant generates a connection-string configuration and a
PostgreSQL Compose service with a healthcheck. The application service depends
on the database with `condition: service_healthy`. The default `memory`
Compose and generated workflow remain byte-identical to 8.16 and contain no
database service.

The generated CI workflow for the complete `efcore` variant restores, builds
and tests the solution, starts the PostgreSQL Compose dependency, and probes
the generated application. The repository smoke is conditional on
`CODEGEN_REQUIRE_DOTNET_SMOKE`/Docker availability according to the existing
.NET policy. The Release 3 readiness audit built both ordinary and audited
`efcore` projects without warnings, ran their native suites (`173/173` and
`174/174`), and exercised both generated Compose stacks against PostgreSQL
18-alpine through readiness, create, read, delete, tombstone and restore HTTP
requests.

## Consequences

* The default .NET generation remains the 8.16 126-CREATE output.
* The EF variant adds only infrastructure/configuration artifacts and rewrites
  no Core or IR artifact.
* Goldens record both variants and exact per-module counts.
* SQLite verifies generated repository behavior without requiring Docker.
* PostgreSQL runtime verification remains an explicit Docker-gated smoke.
* Schema evolution is deliberately not provided; consumers must run an
  external migration/provisioning process before production deployment.

## Alternatives rejected

* Dapper: rejected because it would move SQL construction and identifier
  safety into generated repositories, while EF Core preserves the existing
  persistence-model seam and parameterized LINQ.
* Making EF Core the default: rejected because it would break the no-database
  generated-project gate and the approved memory golden.
* Generated migrations: deferred; schema ownership is external in this
  milestone.
* PostgreSQL in ordinary unit tests: rejected; SQLite in-memory keeps tests
  deterministic and independent of Docker.

## Validation

Acceptance requires the option smoke, exact difference/allowlist smoke, both
variant build/test smokes, lifetime composition tests, deterministic two-run
generation checks, updated goldens generated from the built CLI, and the
PostgreSQL Compose runtime smoke when its required flag and Docker are
available.
