# ADR-120 - .NET Relational Persistence

## Status

Accepted - Milestone 8.17. Milestone 8.27 adds the page order, the storage of
dates and times in UTC and the limits of the SQLite tests.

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

### Page order

Every paged query of the repository, active, deleted or restricted to one
parent, ends its `ORDER BY` with the identifier, ascending, whatever the
direction of the requested `sort`. Without a `sort` the identifier is the only
key. `memory` lists by insertion instead, so the two options return different
default orders, and an `efcore` client that needs creation order must sort by an
attribute that records it.

Before milestone 8.27 the query had no `ORDER BY` without a `sort`, and no
tiebreaker with one. On SQLite an ordinary update between two page requests
repeated one record and dropped another.

An insertion sequence column was rejected: it changes the schema of every table,
and this project generates no migrations, so an application regenerated without
the manual `ALTER TABLE` would fail on every read and write. The identifier needs
no schema change; the generated PostgreSQL DDL is identical before and after.

A page whose offset is at or beyond the total is answered empty without a query,
as `memory` does. The offset is a 64-bit number and `Skip` takes 32 bits, so a
very high page used to wrap around and return records of another page.

### Text order

PostgreSQL sorts text by the collation of the database, so a `sort` on a text
attribute could put `a` before `B`, against
[ADR-111](ADR-111-dotnet-sorting.md). Since milestone 8.29 the sort names the
collation that compares bytes: `C` on PostgreSQL and `BINARY` on SQLite. The
repository chooses the name from the provider of its `DbContext`, and only an
entity with text has that code.

```sql
ORDER BY a."Note" IS NULL, a."Note" COLLATE "C" DESC, a."Id"
```

* The schema does not change, so a database that already exists is corrected at
  once. A collation on the column (`UseCollation`) was rejected: this project
  generates no migrations, so such a database would silently keep the wrong
  order, and SQLite has no collation named `C`.
* Registering a collation named `C` on the SQLite connection of the tests was
  rejected, as a date converter only in the tests was: no real SQLite database
  has it.
* The type is written `global::Microsoft.EntityFrameworkCore.EF`. With plain
  `EF`, a model with a namespace segment or a `plural` of that name stops
  compiling ([ADR-136](ADR-136-dotnet-compilable-names.md)).
* Equality, `contains`, `starts`, `ends`, unique indexes and conflict checks need
  no collation: the default one of a database distinguishes any two different
  texts, also when its locale would treat them as equal. Text has no range
  filter, and the row locks are ordered in .NET.

**The identifier stays without a collation as the last or only key.** Pages are
stable, because no two identifiers tie. Naming `C` would keep PostgreSQL from
using the primary key index for the default page, since an index serves only its
own collation. So the default order of a text identifier follows the database;
`sort` on it follows the character codes.

**Indexes.** For the same reason, a `sort` on a required `unique` text attribute or
on a text identifier no longer uses its index: PostgreSQL reads the matching rows
and sorts them. The count of every page already reads them. On 20,000 rows such a
page took about 5 ms instead of less than 0.1 ms, and its count 2 ms. No index is
generated, because it would change the schema of every application and cost on
every write. An application that needs one creates it, and PostgreSQL then uses it
for a required attribute; an optional one is always sorted, because its first key
is `IS NULL`:

```sql
CREATE INDEX ON articles ("Title" COLLATE "C", "Id");
```

### Dates and times

One value converter in the `DbContext`, applied by convention to every
`DateTimeOffset` property, stores the instant as a UTC `DateTime`:

* Npgsql refuses to write a `DateTimeOffset` whose offset is not zero. The Web
  API accepts one, and the repository reported the refusal as a `409` for a value
  that was not duplicated;
* the SQLite provider cannot order or compare a `DateTimeOffset`, and compares two
  spellings of one instant as different.

The PostgreSQL column stays `timestamp with time zone`. A stored value reads back
in UTC, while the answer of a create still shows the offset that was sent.
A converter only in the tests was rejected: it would hide the first defect and
test a mapping that production does not use.

### Database errors

A write reads the database for a conflict before it saves. Another request can
still store the same value in between, so the save reports it too:

| Failure of a save | Answer |
| --- | --- |
| Unique violation, SQLSTATE `23505` | `409`, the same body as before |
| Any other `DbUpdateException`, such as a missing column (`42703`) or a foreign key (`23503`) | `500`, logged |
| Deadlock, serialization failure, lock timeout, lost connection | `500`, logged, without a retry |

The repository reads the SQLSTATE through `System.Data.Common.DbException`, so
`Infra.Persistence` still imports no Npgsql namespace (ADR-123).

Before milestone 8.28 every `DbUpdateException` was answered as a `409` for a
value that already exists. That hid real defects: the dates Npgsql refused, and
a table without a column the application expects. A client that relied on that
false `409` now receives a `500`. The third row of the table did not change: EF
Core wraps those failures in an `InvalidOperationException`.

SQLite does not report a SQLSTATE. The generated tests make an insert fail with
the PostgreSQL code through a command interceptor, and a unique violation raised
by SQLite itself would surface as an error. That affects tests only.

### PostgreSQL gate

`smoke:postgresql:dotnet` generates an application with `persistence=efcore`,
adds the C# tests of `tests/fixtures/dotnet-postgresql` to it and runs them on a
real server: concurrent creates of one unique value, a missing column, a date
with an offset, the plan of the default page and the order of text in a database
with an English collation. Each test creates and drops its
own database. For a model with relationships it also runs the generated race
tests, fixed interleavings and controls of the row locks (ADR-135). The job
`dotnet-postgresql` of `dotnet-golden-path.yml` requires it, so a missing server
or a skipped test fails.

### Configuration and Compose

The `efcore` variant generates a connection-string configuration and a
PostgreSQL Compose service with a healthcheck. The application service depends
on the database with `condition: service_healthy`. The default `memory`
Compose and generated workflow remain byte-identical to 8.16 and contain no
database service.

The generated CI workflow for the complete `efcore` variant restores, builds
and tests the solution, starts the PostgreSQL Compose dependency, and probes
the generated application.

For a model with relationships only, since milestone 8.25, the job of that
workflow also has a PostgreSQL service for the generated race tests (ADR-135).
It takes a free port of the runner, and the Compose database publishes none, so
the two servers never compete for one; the Compose steps and their cleanup are
unchanged. The Test step names the service in `POSTGRES_TEST_CONNECTION` and runs
with `--fail-skips on`, so a missing server fails the build. Like every generated
workflow, it tests the configuration it builds
([ADR-119](ADR-119-dotnet-generated-continuous-integration.md#build-configuration)).

The repository smoke is conditional on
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
* SQLite verifies generated repository behavior without requiring Docker. The
  tests ask it to reverse unordered reads (`PRAGMA reverse_unordered_selects`), so
  a missing default order fails for every identifier type. With an integer
  identifier SQLite's own order equals the expected one, so a missing tiebreaker
  under a `sort` stays invisible there; a repository test of the generator pins it.
* SQLite does not show the text collation of a PostgreSQL database, the letter
  case of `starts` and `ends`, the use of the primary key index for the default
  order, a SQLSTATE, or a value refused by Npgsql. The PostgreSQL gate covers all
  of them except the letter case.
* The generated Compose stack on PostgreSQL is still verified only by the
  Docker-gated smokes.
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
