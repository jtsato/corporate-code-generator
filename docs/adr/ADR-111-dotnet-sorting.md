# ADR-111 — .NET Collection Sorting

## Status

Accepted — Milestone 8.11. Closes gap X5 of the [.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md). Refines
[ADR-107](ADR-107-dotnet-pagination-and-filtering.md) (the page contract and the insertion-order tiebreak, D3 and D11),
cites [ADR-109](ADR-109-dotnet-localization.md) (the message catalog) and
[ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) D11 (the curated framework type-name lists).
Release 3 stays open (see D11). Milestone 8.27 corrects D1 and D2 for `efcore`, whose default order and tiebreak are the
identifier. Milestone 8.29 states what D2 promises for text in each persistence option.

## Context

Until milestone 8.10 `GET /<entities>` ignored a `sort` parameter, as ADR-107 D1 recorded. The Java Golden Path accepts a
repeatable `sort=<field>:<direction>` ([ADR-041](ADR-041-rest-sorting-runtime-integration.md)) and NestJS the same
([ADR-083](ADR-083-nestjs-sorting.md)). The hand-written .NET references accept lenient forms (a comma list or `a:desc`,
a silent default of ascending, unknown fields ignored, case-insensitive) that a generated contract should not copy.

Milestone 8.11 adds sorting to the collection read of `dotnet-clean-architecture`, composed with the filter and the paging
of ADR-107. The module list, `profile.yaml`, `GenerateCommand.ts`, `packages/core`, `Program.cs`, every `.csproj`, the
gateway signatures and the Java and NestJS packs and goldens are unchanged. Sort by relation or computed field,
configurable null ordering or case folding, a default sort, a sort-count limit and database ordering (milestone 8.17) are
out of scope.

## Decision

### D1 — The REST contract

* `sort=<field>:<direction>`, repeatable; the request order is the precedence. The field is the model attribute's JSON
  name (ordinal, case-sensitive); the direction is exactly `asc` or `desc` and is mandatory. Nothing is trimmed. The value
  must split at `:` into exactly two non-empty segments.
* Every attribute of the entity, including the identifier, is sortable. `rules/SortRules.ts` owns `isSortable(type)` as an
  exhaustive switch over the primitive types (all eight are comparable), so a new primitive type must decide.
* No `sort` means the default order of the persistence option: `memory` lists by insertion and `efcore` by identifier,
  ascending ([ADR-107](ADR-107-dotnet-pagination-and-filtering.md), deviation 8). A duplicated field is accepted (the first key decides). There is no limit on the number
  of `sort` values, as for `filter`.
* The handler adds `string[]? sort`, bound by convention like `filter` (no new namespace). OpenAPI shows an array of
  strings, exactly as for `filter`.
* Errors are the existing `400` `ResponseStatus` with the field `sort[i]` (the index of the offending parameter) and never
  echo a value. The checks run in the order format, field, direction, at most one violation per parameter, and the web
  violations are ordered `page`, `size`, `filter[0..n]`, `sort[0..n]`, then Core's:

  | Failure | Field | Key | Text |
  | --- | --- | --- | --- |
  | not exactly `field:direction` (including an empty value) | `sort[i]` | `common.rest.sort.format.invalid` | `Sort format is invalid.` |
  | unknown field | `sort[i]` | `common.rest.sort.field.unsupported` | `Unsupported sort field.` |
  | direction other than `asc` or `desc` | `sort[i]` | `common.rest.sort.direction.unsupported` | `Unsupported sort direction.` |
  | Core, field outside the entity (defense in depth) | `sort[i]` | `common.sort.field.unsupported` | `Unsupported sort field.` |

  Each key has an English and a Brazilian Portuguese text; the wallet catalog goes from 18 to 22 keys per locale and the
  catalog-completeness test keeps passing because every key is emitted in generated source.

### D2 — Ordering semantics

* A value that is absent (an optional attribute left null) sorts after every present value in both directions: the
  comparison takes the direction as an argument and does not negate a result.
* Text is compared ordinally (`string.CompareOrdinal`, UTF-16 code units, case-sensitive: `B` before `a`). Native probe:
  `IComparable.CompareTo` on a string is culture-sensitive, so it is not used. Booleans order false before true, numbers
  numerically (`1.50` equals `1.5`), dates by day, date times by instant, uuids by their canonical text order (the
  `Guid.CompareTo` order).
* The order of text does not depend on a locale or, with `efcore`, on the collation of the database: the query names one
  that compares bytes ([ADR-120](ADR-120-dotnet-relational-persistence.md#text-order)). That is the order of the code
  points, for a database whose encoding is UTF-8. `memory` compares UTF-16 code units, so the two options agree for every
  text without a character outside the Basic Multilingual Plane. Such a character (an emoji, a rare ideograph) goes after
  every other one with `efcore`, and before U+E000 to U+FFFF (private use, compatibility ideographs, full-width forms)
  with `memory`. Changing `memory` was rejected: the case is rare, and its output would change for every application.
* Values of different types, or that are not comparable, throw `InvalidOperationException`; a REST request cannot reach it.
* With `memory` the tiebreak is the insertion sequence of ADR-107 D3, ascending in both directions: the matches are
  already in that order and `Enumerable.Order` is stable (native probe), so descending does not reverse equal keys. With
  `efcore` the tiebreak is the identifier, also ascending in both directions, as the last key of the `ORDER BY`
  ([ADR-120](ADR-120-dotnet-relational-persistence.md#page-order)).
* Sorting runs after the filter and before the slice, so `totalItems` and `totalPages` do not change.

### D3 — Core

`Core.Commons.Paging` gains `enum SortDirection { Ascending, Descending }` and `sealed record SortOrder(string Field,
SortDirection Direction)`, which validate nothing (like `FilterCondition`). `PageRequest(int page, int size,
IReadOnlyList<SortOrder>? sort = null)` keeps a defensive copy in `Sort`, never null, and rejects a null element with
`ArgumentException`; `Violations` and the constants are unchanged. `Get<T>PageQuery` gains `Sort`; its validator reports a
field outside the entity as `sort[i]` / `common.sort.field.unsupported`; the use case passes `query.Sort` to the
`PageRequest`. The gateway ports and every fake gateway are unchanged because the sort travels in the `PageRequest`.

### D4 — Infra.Persistence

The shared `Infra.Persistence.Commons.Sorting.InMemorySort.Compare(object?, object?, SortDirection)` owns the semantics of
D2. The repository reads each sort key once per match through the generated `ValueOf` (an unknown field throws
`InvalidOperationException("Unknown field.")`; the text was "Unknown filter field." and is reworded because sort reaches it
too, an internal message that is not in the catalog) and orders the matches with `Order(Comparer)`.

### D5 — Web API

The shared `EntryPoint.WebApi.Commons.Presenters.SortParser` splits and validates the values; the direction aliases and the
messages are rendered from `rules/SortRules.ts`. The presenter holds the entity's `SortFields` (model data) and
`ToPageQuery(page, size, filter, sort)`.

### D6 — Rules decide, templates render

`SortRules.ts` (aliases, field, keys, texts, `isSortable`), `LocalizationRules.ts` (the four texts in both locales) and the
transformer (allowlist, per-attribute test list, the tie test driven by the first non-identifier attribute and the null
test by the first optional attribute, both zero-or-one arrays) own every decision. No template adds a conditional.

### D7 — Reserved names

`GENERATED_TYPE_LOCATIONS` goes from 22 to 26 shared names: `SortDirection` and `SortOrder` (`Core.Commons.Paging`),
`InMemorySort` (`Infra.Persistence.Commons.Sorting`) and `SortParser` (`EntryPoint.WebApi.Commons.Presenters`);
`DOTNET015`, `DOTNET017` and `DOTNET019` extend automatically. The new `Sorting` segment needs no
`RESERVED_LAYOUT_SEGMENTS` entry. Generated type names per entity stay at 44. None of the four names is in the three
framework lists (only `SortKey` and `SortVersion` begin with "Sort"), and no new framework namespace is imported, so the
lists are not regenerated.

### D8 — Tests

Per entity the generated tests add: Core `PageRequestTests` +2 (shared) and the use case +2 (sort passed on in order,
unsupported field by position); infra-persistence `InMemorySortTests` +7 (shared) and the provider +3 (sort before
slicing with unchanged totals, sort after filtering, unknown field) plus one tie test (an entity with a value besides the
identifier) and one null test (an optional value); web API +6 (repeated sorts in order, malformed, unsupported field,
unsupported direction, page, filter and sort failures in order, localized) plus one ascending test per attribute;
Bootstrap +1. The existing page tests compare the received `PageRequest` field by field (four assertions changed) because
the record's `Sort` is a list compared by reference.

### D9 — Smokes

`smoke:build:dotnet` adjusts its formulas (the wallet passes 157 native tests and the primitives model 406).
`smoke:generated-project:dotnet` goes from 16 to 18 tests: sorting by balance and identifier in both directions, a
multi-key sort, a tie that keeps creation order in both directions, a repeated field, sort composed with filter and paging
with unchanged totals; and invalid sorts (`sort=balance`, `sort=`, a third segment, an unknown or differently-cased field,
an unknown or upper-case direction, an index above zero, the mixed order of page, filter and sort failures and a
Brazilian Portuguese text), each `400` with the exact field and no echo. The OpenAPI test also pins the `sort` array
parameter. `smoke:dotnet` extends its path arrays to 118 files.

### D10 — Files

The manifest grows by five templates (113 to 118): `SortDirection` and `SortOrder` in Core, `InMemorySort` and its tests in
infra-persistence and `SortParser` in web-api. Thirteen existing goldens change (`PageRequest`, the page query, its
validator, the page use case, `WalletRepository`, the presenter, the endpoints, `MessageCatalog`, `PageRequestTests`, the
use-case, provider and endpoint page tests and `CompositionRootTests`). Dry-run counts are in
[Current State](../project/CURRENT-STATE.md#milestone-811-validation).

### D11 — Release readiness

Milestone 8.11 closes gap X5. Release 3 is not complete: uniqueness and `409`, OpenAPI enrichment, containers, generated CI,
relational persistence, soft delete, auditing and the module boundary gate remain planned.

## Divergences from the Java and NestJS contracts

1. The violation field is `sort[i]` (as NestJS and the .NET filter); Java reports the plain field `sort`.
2. The blank-value key `common.rest.sort.required` of Java is folded into `common.rest.sort.format.invalid`.
3. `SortOrder` names its member `Field` (as `FilterCondition`); Java and NestJS call it `property`.
4. A Core-side check of the field exists (`common.sort.field.unsupported`) beside the REST one, as the filter has.
5. Null ordering and string comparison are specified (the NestJS behavior); Java defines neither.

## Alternatives rejected

* **`sort=balance,desc` or a comma list**: collides with values containing commas and with the repeatable form of the other
  Golden Paths.
* **A default direction**: hides a client mistake; the filter is strict in the same way.
* **Sort inside the gateway signature**: a second parameter on every gateway and fake; `PageRequest` already carries paging
  and is where Java and NestJS place the sort.
* **Locale-aware string comparison**: the order would depend on the host culture.
* **Null as the smallest value**: it changes position with the direction.
* **A per-type or model-level sortable policy**: no product need; `isSortable` is the place to add one.

## Discrepancies with earlier ADRs

* ADR-107 D1 said `sort` is ignored and D11 handed sorting to this milestone; both are closed here.
* ADR-107 D3 wrote the in-memory repository's page without a sort; the repository now orders the matches by the request.
* The unknown-field text of the repository was "Unknown filter field." (ADR-107); it is now "Unknown field.".

## Consequences and risks

* The in-memory page evaluates every key of every match on each request; it is a reference implementation replaced by the
  relational milestone.
* `PageRequest` equality includes the `Sort` list by reference; code that compares whole requests must compare fields.
* A sort on a field the model later makes non-sortable is rejected by the allowlist, not by the repository.
