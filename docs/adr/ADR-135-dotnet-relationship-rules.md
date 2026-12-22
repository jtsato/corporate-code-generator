# ADR-135: .NET relationship rules

## Status

Accepted. Milestone 8.24 implements the rules for the `memory` persistence option. Milestone 8.25 extends this ADR with the row locks of `efcore`, which until then checks nothing. `GEN001` keeps relationship models unreachable from the CLI until milestone 8.26 ([ADR-131](ADR-131-capability-driven-relationship-guard.md)).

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
- **One gate.** `PersistenceTransaction` is one singleton per application over a `SemaphoreSlim(1, 1)`. A guarded provider checks and then makes one repository write, all in one pass through the gate. The wait starts before the `try`, so a canceled wait does not release a gate it never entered.
- **Who takes it.** A child on create, `PUT`, `PATCH` and restore; a parent on deletion. Reads, the deletion of a child and the create, update and restore of a parent do not, because none of them can leave an active child without a parent. An entity without relationships keeps its plain providers.
- **Four guarded templates** replace the plain provider templates where needed. `RelationshipGuardRules.ts` and `createRelationshipGuardTemplateModel.ts` prepare the conditions, the messages and their order; the templates only loop.
- **No lock order here.** One gate serializes every guarded write, so an order between parents cannot be observed. The order of the row locks belongs to milestone 8.25, where it can be tested.
- **Rejected names.** In a model with relationships, an entity named `PersistenceTransaction`, or `<Other>Repository` or `<Other>Entity` of another entity, is `DOTNET015`: the guarded providers and their tests import both types and would not compile. Without relationships these names work and stay accepted.

### What the gate does not protect

- **Several instances.** Each process has its own data and its own gate. The generated README says so when the model has relationships.
- **Code that calls a repository directly**, outside the providers.
- **A provider called from inside the gate** waits forever: the gate is not reentrant, so generated providers never call providers.
- **Two concurrent `PATCH` requests of one child.** The use case reads before the gate, so the last write wins; the parent finally written is still checked.

### Why `efcore` checks nothing yet

The same checks without row locks pass every generated test on SQLite and still lose the race against a concurrent deletion on PostgreSQL, which left orphans in nearly every race of the design experiment. That state would look finished. `efcore` therefore keeps the providers of milestone 8.23, its README promises nothing, and two repository tests fail as soon as it gains checks. Its message catalog already carries the conflict texts, because the web API module does not know the persistence option.

## Consequences

- Differences from Java: a restore under a parent that never existed answers 409 instead of 404, which the API cannot reach because no row is physically deleted; and a wait for the gate has no timeout of its own, only the cancellation of the request, while a Java lock timeout answers 500.
- Guarded writes of the whole application run one at a time. An uncontended pass costs less than a microsecond.
- Each relationship adds two generated test classes. The interleavings are fixed by holding the gate, never by sleeping. They need a third parent record, so they are not generated for a parent with a unique boolean, a boolean identifier or a unique group of booleans only.

## Alternatives rejected

- **A lock per parent**: finer, but it needs a lock order, for writes that do no I/O.
- **Checks in the use cases**: the check and the write would not share the gate, or Core would know about persistence.
- **Checks in `efcore` now, locks later**: see above.
- **Rejecting the reserved names in every model**: it would reject models that compile today.
