# ADR-135: .NET relationship rules

## Status

Accepted. Milestone 8.24 implements the rules for the `memory` persistence option, and milestone 8.25 for `efcore`, with a database transaction and row locks. Since milestone 8.26 the profile declares the capability, so the CLI generates both ([ADR-131](ADR-131-capability-driven-relationship-guard.md)).

## Context

[ADR-134](ADR-134-dotnet-relationship-naming-and-mapping.md) generates the foreign key and the sub-resource, but no write checks its parent. The Java multi-module Golden Path does, inside a transaction that locks the parent rows ([ADR-130](ADR-130-java-relationship-transactions-and-locking.md)). The in-memory repositories have no transaction: each one locks only itself, so a check in one repository and a write in another can be separated by a deletion.

## Decision

An active record always has an active parent. Codes, message keys and the order of the errors are those of Java.

| Case | Answer |
| --- | --- |
| Create, `PUT` or `PATCH` whose parent is missing or deleted | 404 `customer.not-found` |
| Restore whose parent is deleted | 409 `order.billing-customer-deleted` |
| Deletion of a parent with active children | 409 `customer.has-orders` |
| Optional foreign key without a value | no check |

- **Order of the errors.** Parents are checked by table name, then by foreign key name, and the first failure is reported; missing and deleted weigh the same. A parent error comes before the repository's own answer: before a repeated identifier or unique value, and before the 404 of an unknown child on `PUT`. `PATCH` is the exception, because its use case reads the child first. A parent that did not change is checked again.
- **Messages.** The two conflict texts are Java's in `en` and `pt-BR`. The not-found and already-exists texts keep the .NET wording. A relationship error has no `fields`.
- **One gate in `memory`.** `PersistenceTransaction` is one singleton per application over a `SemaphoreSlim(1, 1)`. A guarded provider checks and then makes one repository write, all in one pass through the gate. The wait starts before the `try`, so a canceled wait does not release a gate it never entered.
- **Who takes it.** A child on create, `PUT`, `PATCH` and restore; a parent on deletion. Reads, the deletion of a child and the create, update and restore of a parent do not, because none of them can leave an active child without a parent. An entity without relationships keeps its plain providers.
- **Four guarded templates** replace the plain provider templates where needed. `RelationshipGuardRules.ts` and `createRelationshipGuardTemplateModel.ts` prepare the conditions, the messages and their order; the templates only loop.
- **No lock order in `memory`.** One gate serializes every guarded write, so an order between parents cannot be observed.
- **Rejected names.** The guarded providers and their tests refer to types that a model without relationships does not. A name spelled like one of them would not compile, and is rejected only in a model with relationships: see [Rejected names](#rejected-names).

### Transactions and row locks in `efcore`

The checks alone pass every generated test on SQLite and still lose the race against a concurrent deletion on PostgreSQL. The same guarded providers therefore run in a database transaction and lock rows before they check:

- **`PersistenceTransaction`** is a scoped class over the `DbContext` of the request. It rejects a database provider other than Npgsql or SQLite with `NotSupportedException` before any work, clears the change tracker, opens an explicit `READ COMMITTED` transaction and commits after the work. An entity tracked before the lock could be out of date, and under a stricter isolation level a check would not see what was committed while it waited.
- **Only guarded writes** open it. Reads, the plain providers and every application without relationships are unchanged. EF Core rejects a transaction inside another one, so a provider that called a guarded provider would fail instead of waiting.
- **Order of a guarded write**: its own row, the parent rows, every check in the order above, and the repository write last. A restore reads its own record between the two locks, because the record names the parents. A creation has no row of its own yet.
- **One lock order for the whole application**, computed by `RelationshipLockOrderRules.ts`: a child table before its parents and, among the tables that are free to come next, the first by name. Comparing tables two at a time, by relationship and then by name, can form a circle; the order by table name alone, which Java uses, can deadlock.
- **Rows of one table** are locked by one statement each, `SELECT ... FOR UPDATE`, over the distinct identifiers in ascending order (`StringComparer.Ordinal` for text), so two foreign keys to one parent never lock in opposite orders.
- **SQLite takes no row lock**: it admits one writer. The generated tests on SQLite prove the checks, the transaction and the foreign key, not the locks.
- **Foreign key and index** come from the EF Core mapping ([ADR-134](ADR-134-dotnet-relationship-naming-and-mapping.md)). They stop a physically missing parent, not a soft-deleted one.
- **No retry.** A deadlock, a lost connection or a timeout is a logged 500 ([ADR-120](ADR-120-dotnet-relational-persistence.md#database-errors)). The generated README warns against `EnableRetryOnFailure`, which rejects these transactions.

### How the row locks are tested

- **Race tests in the generated application**, one class per relationship with the same exception as the guard tests: 25 rounds of a creation, and of a restore, against the deletion of the parent, and, where child and parent have a parent record in common, of writing both at once, which a wrong order turns into a deadlock. They run on the server named by `POSTGRES_TEST_CONNECTION`, each on a database with a random name that it drops. Without a server they are skipped with the reason; the generated CI starts one and fails on a skip.
- **Fixed interleavings in this repository** (`smoke:postgresql:dotnet`), because a race can pass by luck. Another transaction holds the parent row until `pg_stat_activity` reports that both requests wait, so their order is certain: creation, move and restore against deletion in both orders, and two cases that deadlock under a wrong order.
- **Controls in the same smoke** edit the generated source: without the locks 5 of the 6 interleavings leave an orphan and the sixth does not wait, and with either order reversed PostgreSQL answers `40P01`.

### What the gate and the locks do not protect

- **Several instances of `memory`.** Each process has its own data and its own gate. The generated README says so when the model has relationships. With `efcore` the locks belong to the database, so instances may share it.
- **Rows written by another program**, or before the rules existed. The generated README has the queries that find them.
- **Code that calls a repository directly**, outside the providers.
- **A provider called from inside the gate** waits forever: the gate is not reentrant, so generated providers never call providers. In `efcore` the same mistake fails at once.
- **Two concurrent `PATCH` requests of one child.** The use case reads before the gate or the locks, so the last write wins; the parent finally written is still checked.

### Rejected names

These names are rejected only in a model with relationships, for both persistence options, so that a model stays valid when the option changes. Each message says that the model has relationships and names the type in conflict. Without relationships the names keep the rules they had.

| Code | Name | Conflict |
| --- | --- | --- |
| `DOTNET015` | an entity named `PersistenceTransaction`, `ApplicationDbContext`, `PostgreSqlTestDatabase`, or `<Other>Repository` or `<Other>Entity` of another entity | a file refers to the entity and to the generated type (`CS0104`) |
| `DOTNET020` | an entity named like a public type of `Microsoft.EntityFrameworkCore`, such as `DbContext` or `ModelBuilder` | the guard and race tests of `efcore` import that namespace (`CS0104`) |
| `DOTNET017` | a root namespace segment or a plural that becomes `PersistenceTransaction`, `PostgreSqlTestDatabase`, `ActivatorUtilities`, `CoreEventId`, `DeleteBehavior`, `IDatabaseProvider`, `IDbContextOptions`, `IsolationLevel`, `NpgsqlCommand`, `NpgsqlConnection` or `NpgsqlConnectionStringBuilder` | the simple name resolves to the namespace (`CS0118`, `CS0234`) |

- The list of EF Core types is derived from the restored packages (111 types) and not reproduced one by one: `DbContext`, `DbContextOptions`, `DbUpdateException`, `DeleteBehavior` and `ModelBuilder` were seen to fail in a build. `smoke:build:dotnet` fails when the packages and the list differ.
- Of the segments, `PersistenceTransaction` and `PostgreSqlTestDatabase` were reproduced in a complete generated project. The others were found by building a generated project with the candidate names declared as namespaces. As a plural only the first three were seen to fail; the others are rejected there too, to keep one list, as `DOTNET017` already does.
- [ADR-136](ADR-136-dotnet-compilable-names.md) adds, for an entity at one end of a relationship, the names of the types of the other end that the code of the relationship imports, and two gates that find a missing name.
- Another name for the generated types was rejected: a user can write any name, and a fully qualified name in the templates would protect one type at a time.

## Consequences

- Differences from Java: a restore under a parent that never existed answers 409 instead of 404, which the API cannot reach because no row is physically deleted; and a wait for the gate has no timeout of its own, only the cancellation of the request, while a Java lock timeout answers 500.
- With `memory`, guarded writes of the whole application run one at a time. An uncontended pass costs less than a microsecond. With `efcore`, only writes that share a row wait for each other, and each distinct locked row costs one more round trip.
- `FOR UPDATE` on a parent also holds back another child of the same parent for the length of one write. `FOR SHARE` would let both pass; it was not tested.
- Tests on SQLite can pass without the locks, so a change to the guarded providers of `efcore` needs the PostgreSQL smoke.
- Each relationship adds two generated test classes, and a third in `efcore`. The interleavings of the guard tests of `memory` are fixed by holding the gate, never by sleeping. They need a third parent record, so they are not generated for a parent with a unique boolean, a boolean identifier or a unique group of booleans only.

## Alternatives rejected

- **A lock per parent**: finer, but it needs a lock order, for writes that do no I/O.
- **Checks in the use cases**: the check and the write would not share the gate, or Core would know about persistence.
- **Checks in `efcore` without locks**: they pass on SQLite, leave orphans on PostgreSQL and would look finished.
- **Rejecting the reserved names in every model**: it would reject models that compile today.
