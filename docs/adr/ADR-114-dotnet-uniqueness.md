# ADR-114 — .NET Uniqueness and the Identifier Conflict

## Status

Accepted — Milestone 8.12. Closes gap X6, finding F1 and decision XD6 of the
[.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md). Refines
[ADR-104](ADR-104-dotnet-in-memory-infra-persistence.md) (D4: a duplicate identifier was an
`InvalidOperationException`, a `500`, with its hand-off to "the uniqueness work") and
[ADR-110](ADR-110-dotnet-crud.md) (divergence 3: no `409` on update). Cites
[ADR-105](ADR-105-dotnet-web-api-entrypoint-and-error-contract.md) (`ResponseStatus`, `FieldViolation`),
[ADR-109](ADR-109-dotnet-localization.md) (the message catalog) and
[ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) D11 (the curated framework type-name lists).
Release 3 stays open (see D11).

## Context

`unique` and `uniqueGroups` were accepted by the model and ignored by `dotnet-clean-architecture`, and `POST` of an
identifier that already exists answered `500` (finding F1). The Java Golden Path checks the identifier, every unique
attribute and every composite group in the persistence provider before saving and answers `409`
([ADR-044](ADR-044-create-conflict-runtime-integration.md), [ADR-054](ADR-054-composite-unique-groups.md)); NestJS does
the same in its in-memory repository ([ADR-084](ADR-084-nestjs-package-i18n-and-in-memory-uniqueness.md)). Both use one
key, `<entity>.already-exists`, for every kind of conflict and report no field. Milestone 8.10 added update and partial
update, so the check has to cover create, `PUT` and `PATCH`.

Milestone 8.12 renders the checks and the `409` for `dotnet-clean-architecture`. The module list, `profile.yaml`,
`GenerateCommand.ts`, `packages/core`, `Program.cs`, every `.csproj`, `appsettings.json`, the gateway signatures, the use
cases and the Java and NestJS packs and goldens are unchanged. Soft delete (8.18), database constraints (8.17), case or
whitespace normalization and a pre-check gateway port are out of scope.

## Decision

### D1 — Where the check lives

In the generated in-memory repository's write path. The providers stay pass-throughs and Core is untouched: no `Exists`
port (a Core query followed by a write is not atomic by construction, and it would add use case and fake registrations
for nothing). Java and NestJS check in the provider; here the repository is the only place that can make check and write
atomic.

### D2 — Atomicity and its limits

`AddAsync`, `ReplaceAsync` and `RemoveAsync` take one private `lock (gate)` around the whole check and write (no `await`
inside); reads stay lock-free on the `ConcurrentDictionary`. Measured on a scratch wallet under SDK 10.0.116: 200 rounds
of 32 concurrent creates with distinct identifiers and the same unique balance gave exactly one winner every round; the
same code without the lock gave 12 winners in the first round. `ReplaceAsync` answers null (a `404`) for an unknown
identifier before it looks at any conflict. Honest limits: the guarantee holds inside one process only, every write scans
the stored entities (O(n), a reference implementation), and the real barrier is the unique index the relational
persistence of milestone 8.17 adds.

### D3 — The contract

`ConflictException : CoreException` in `Core.Commons.Exceptions` carries a message key, a default text and a defensive copy
of an `IReadOnlyList<FieldViolation>` (the shape of `ValidationException`; a null list throws). `WebApiExceptionHandler`
maps it to `409` in the existing `ResponseStatus` shape: `message` is `<entity>.already-exists` ("Wallet already
exists."), `fields` has one entry per conflicting field with the model attribute name and the shared text "Value is
already in use.". A value, the stored entity's identifier and the candidate's values are never in the body. OpenAPI lists
`409` on `POST`, `PUT` and `PATCH`. The fields are deduplicated and ordered: the identifier (create only), the unique
attributes in model order, then each group's members in declared order. A create that repeats both the identifier and a
unique balance reports both.

### D4 — Null semantics and equality

As Java (ADR-054) and NestJS (ADR-084): a unique attribute conflicts only when the candidate value is present; a group
conflicts only when every one of its members is present; two absent values never conflict, and an optional member makes
its group inert while it is absent. Equality is C# `==` on the typed property: text is ordinal and case-sensitive,
decimals compare numerically (`1.0` equals `1.00`), a `datetime` by instant, and nothing is trimmed or case-folded. A
required member adds no presence guard (it would be dead code on a value type). An identifier declared `unique` adds no
check: the identifier check already covers it.

### D5 — Update and partial update

The candidate is compared with every OTHER stored entity: a replacement leaves its own entry out, so keeping its own
values is not a conflict. `PATCH` merges and reaches the same gateway, so it needs no code of its own. An update of an
identifier that is not stored stays a `404`.

### D6 — Messages

The wallet catalog grows from 22 to 24 keys per locale: `<entity>.already-exists` (en "Wallet already exists.", pt-BR
"Recurso Wallet já existe.", the neutral entity wording of ADR-109; every entity contributes one, identifier-only ones
included) and `common.conflict.value.duplicate` (en "Value is already in use.", pt-BR "O valor já está em uso."). Both
literals appear in the repository source, so the catalog completeness test passes unmodified.

### D7 — Rules and the generated tests

`rules/UniquenessRules.ts` owns the decisions: the equality condition of a check (with the presence guard of an optional
member), an exhaustive `isUniqueComparable` switch over the primitive types, and the simulation of the fields a conflict
reports. The transformer derives from it the repository's checks and every uniqueness test, so a test cannot expect what
the repository does not do. Per entity: a rejection per unique attribute and per group with its exact fields; an accepted
partial match per group with a member that is not unique on its own; one accepted absent value (the first optional unique
attribute) and one accepted group with an absent member (the first whose remaining members match nothing); and, when any
check exists, the entity's own values accepted on update, another entity's values rejected on update and an unknown
identifier answering null before any conflict. Over HTTP the Bootstrap tests cover the repeated identifier (in both
locales) and a repeated unique value. Templates only loop over zero-or-one arrays; the only template conditional stays
`{%- if folder.projects.length %}`.

### D8 — Fixtures

Entities that tie on a value cannot share a unique one. The equal-values sort test takes the first sortable attribute that
is not unique on its own and gives every other attribute the second sample, so the wallet (whose only attribute is unique)
loses that test and the composite example keeps it on `balance`. The position test of the update provider replaces the
entity with its own values (the page order is what it proves). The generated-project smoke no longer ties wallets on a
balance; its tie assertion moved to the composite project.

### D9 — Framework names

`ConflictException` joins the shared generated names (27, 26 before) and DOTNET015/017/019/020 extend automatically. It is
in none of the three framework lists, and `StatusCodes.Status409Conflict` is in an imported namespace, so the lists are
not regenerated and their staleness checks passed unmodified. The OpenAPI test reads the response codes with
`EnumerateObject`, because `JsonValueKind` would have been a new web API type name.

### D10 — What milestone 8.18 must change (not built here)

Uniqueness must apply to active rows only (a tombstone releases its unique values and group tuples, ADR-052) while the
identifier stays reserved by tombstones (as NestJS `existsAnyById`), a restore must run the unique check again, and the gate
must cover soft delete and restore.

### D11 — Counts and release readiness

Templates: 2 added (120 in the pack). Generated files for the wallet: 120 (118 before). Goldens: 2 added, 10 changed, 108
unchanged. The wallet passes 167 tests (157 before), `composite-unique-service` 174 (162 before) and the primitives model
436 (406 before). Dry-run counts and every gate are in
[CURRENT-STATE](../project/CURRENT-STATE.md#milestone-812-validation). Release 3 is not complete: repository hygiene,
environment configuration, containers, generated CI, relational persistence, soft delete, auditing and the module boundary
gate stay planned.

## Divergences from the Java and NestJS contracts

1. `409` carries `fields` (names only); Java and NestJS answer with a message and no field.
2. The check runs inside the repository's lock, not as a provider pre-check, so check and write are atomic in the process.
3. One shared field text instead of an entity-specific one.
4. The pt-BR entity wording is neutral (ADR-109), not translated per entity.
5. The same `already-exists` key serves identifier, attribute, group and update conflicts, as in the other two paths.

## Alternatives rejected

* **A Core `Exists` gateway port**: not atomic, and six more registrations per entity for no gain.
* **The check in the providers**: the repository is the only place that can hold the lock across check and write.
* **Add first, validate afterwards**: a rejected write would be visible for a moment.
* **A key per attribute**: a larger catalog, and wrong for the member of a composite group.
* **Reporting the values**: a value is data the client sent; the names are enough to act on.
* **Case-insensitive or trimmed text**: Java and NestJS compare exactly.

## Consequences and risks

* The lock serializes writes of one repository; reads and unrelated entities are not affected.
* Every write scans the stored entities; acceptable for the in-memory reference implementation.
* A model whose every non-identifier attribute is unique has no equal-values sort test, and a group with a member that is
  unique on its own gets no partial-match or absent test (it is still checked).
* Existing smoke fixtures that reused a balance were renumbered; no assertion was loosened.
