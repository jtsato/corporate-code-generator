# ADR-107 — .NET Pagination and Filtering

## Status

Accepted — Milestone 8.7. Closes gap X1 of the [.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md).
Refines [ADR-104](ADR-104-dotnet-in-memory-infra-persistence.md) D4 (the in-memory store),
[ADR-105](ADR-105-dotnet-web-api-entrypoint-and-error-contract.md) D1, D12 and the "nineteen generated names" wording
of its reserved-names section, and [ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) D6 (the
generated-project gate). Release 3 stays open (see D12).

## Context

Milestones 8.2 to 8.5 generate create and get-by-id only; nothing reads a collection. The Java
([ADR-029](ADR-029-core-paging-common-model.md), [ADR-033](ADR-033-core-filter-common.md),
[ADR-040](ADR-040-rest-filtered-paging-runtime-integration.md)) and NestJS
([ADR-077](ADR-077-nestjs-pagination-and-filter-foundation.md)) Golden Paths already generate a paged and filtered
collection read, and the four hand-written .NET references have paging types in `Core/Commons/Paging`. Milestone
8.7 generates the same capability for `dotnet-clean-architecture`: paging and filter types in Core, a per-entity
collection use case, an in-memory implementation behind a new gateway port, a `GET /<entities>` endpoint and its
tests. Sorting (8.11), update and delete (8.10), localization (8.9), health checks (8.8), relational persistence
(8.17), soft delete (8.18), uniqueness and `409` (8.12), `OR` or nested filter groups, escaping and a filter-count
limit are out of scope. The generator's module list, `profile.yaml` and `GenerateCommand.ts` are unchanged.

The decisions below were measured on SDK 10.0.115: the wallet profile restores, builds with zero coded
diagnostics and passes 67 of 67 generated tests, `[build, core, infra-persistence, web-api]` and every other
selection pass their counts, and a primitives model passes 178 of 178.

## Decision

### D1 — The REST contract

* Route `GET /<kebab(T)>s` in the group that already holds `POST` and `GET /{id}`; operation name
  `Get<T>Page` (`GetWalletPage`); it produces `ResponseStatus` for `400` and answers `Ok<<T>PageResponse>`. The handler
  takes `string? page, string? size, string[]? filter, IGet<T>PageUseCase useCase, CancellationToken` and binds by
  convention (no `[FromQuery]`, so no new framework namespace is imported).
* `page` is zero-based, default `0`; `size` defaults to `20` and is `1..100`. A page past the end is `200` with
  empty `items` and correct totals.
* Envelope `{"items":[...],"page":0,"size":20,"totalItems":1,"totalPages":1}`; `page` and `size` are `int`,
  `totalItems` and `totalPages` are `long`; `totalPages` is `0` when `totalItems` is `0`, else the ceiling. Each
  entity has its own `<T>PageResponse` with explicit `[JsonPropertyName]`.
* Filter: `filter=<field>:<operator>[:<value>]`, repeatable, combined with `AND`. The field is the model attribute's
  JSON name (ordinal, case-sensitive). The value is everything after the second colon, so it may contain `:`.
  Operators, as lower-case aliases: `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `contains`, `starts`, `ends`, `in`,
  `isnull`, `notnull`.
* Allowed operators by type: `string` allows `eq ne contains starts ends in isnull notnull`; `boolean` and `uuid`
  allow `eq ne in isnull notnull`; `int32`, `int64`, `decimal`, `date` and `datetime` allow
  `eq ne gt gte lt lte in isnull notnull`.
* Values are parsed in the web API only, strictly and with the invariant culture: a string is any non-empty text,
  not trimmed; a boolean is exactly `true` or `false` (not `bool.TryParse`); `int32` and `int64` use
  `InvariantText` with `AllowLeadingSign`; a decimal allows a leading sign and a decimal point and compares
  numerically (`1.50` equals `1.5`); a uuid is the `D` format; a date is `yyyy-MM-dd`; a date time is ISO with an
  explicit offset or `Z` and is compared by instant (a `+` offset must be sent as `%2B`). `in` splits at `,`, with no
  trimming and no empty element.
* Null semantics: `isnull` and `notnull` take no value; every other operator is false on an absent value, so `ne`
  does not match an absent one.
* Errors are the existing `400` `ResponseStatus`, whose `message` is the text the 8.4 exception handler already
  emits for a `ValidationException` (`Invalid request.`); no new text is introduced. `fields` lists `{name, message}`
  and never echoes a value (`i` is the zero-based index of the offending `filter` parameter):

  | Failure | Field | Key | Text |
  | --- | --- | --- | --- |
  | `page` or `size` is not an integer | `page` or `size` | `common.error.invalid-value` | `Invalid value.` |
  | `page` < 0 | `page` | `common.paging.page.invalid` | `Page index must be greater than or equal to zero.` |
  | `size` < 1 | `size` | `common.paging.size.invalid` | `Page size must be greater than zero.` |
  | `size` > 100 | `size` | `common.paging.size.too-large` | `Page size must be less than or equal to 100.` |
  | bad syntax | `filter[i]` | `common.rest.filter.format.invalid` | `Filter format is invalid.` |
  | unknown field | `filter[i]` | `common.rest.filter.field.unsupported` | `Unsupported filter field.` |
  | unknown operator | `filter[i]` | `common.rest.filter.operator.unsupported` | `Unsupported filter operator.` |
  | operator not allowed | `filter[i]` | `common.rest.filter.operator.not-allowed` | `Filter operator is not allowed for this field.` |
  | value missing | `filter[i]` | `common.rest.filter.value.required` | `Filter value is required.` |
  | value on `isnull` or `notnull` | `filter[i]` | `common.rest.filter.value.not-allowed` | `Filter value is not allowed for this operator.` |
  | wrong type or empty value | `filter[i]` | `common.rest.filter.value.invalid` | `Filter value is invalid.` |

  The web layer collects its own violations (a `page` or `size` that is not an integer, then every filter failure)
  into one `ValidationException`, in the order `page`, `size`, `filter[0..n]`; the range errors come from Core
  afterwards. A request with a type error therefore reports that error and not the range of a different parameter.
* The Core validator's unsupported-field violation (`common.filter.field.unsupported`, `filter[i]`, `Unsupported
  filter field.`) is defense in depth for callers other than REST: a REST request is rejected earlier by
  `FilterParser` with `common.rest.filter.field.unsupported`.
* `sort` is ignored like any unknown query parameter; sorting is milestone 8.11.

### D2 — Core

* `Core.Commons.Paging`: `PageRequest` (a sealed record with `Page`, `Size`, `long Offset` computed as
  `Page * Size` without overflow, the constants `DefaultPage` 0, `DefaultSize` 20 and `MaxSize` 100, and the public
  static `Violations(int page, int size)`, the single owner of the paging rules; the constructor throws
  `ValidationException` built from it) and `PageResult<T>` (`Items`, `Page`, `Size`, `TotalItems`, and the computed
  `long TotalPages`; its invariants throw `ArgumentNullException` and `ArgumentOutOfRangeException`).
* `Core.Commons.Filters`: `enum FilterOperator`, `sealed record FilterCondition(string Field, FilterOperator
  Operator, IReadOnlyList<object> Values)` and `sealed record FilterExpression(IReadOnlyList<FilterCondition>
  Conditions)` with a static `Empty`. They validate nothing. The values are typed objects, parsed by the web API:
  Core never parses text (ADR-103 D2).
* Per entity: `Get<T>PageQuery` (`int? Page`, `int? Size`, `FilterExpression? Filter`, the `T?` inputs Core uses
  everywhere), the internal static `Get<T>PageQueryValidator` (the paging violations plus one `filter[i]` violation
  per condition whose field is not in a model-rendered set, thrown once), the port `IGet<T>PageGateway`
  (`ExecuteAsync(PageRequest, FilterExpression, CancellationToken)` returning `PageResult<T>`) and
  `IGet<T>PageUseCase` with `Get<T>PageUseCase`, which validates, applies the defaults and calls the gateway with
  `filter ?? FilterExpression.Empty`.
* `GeneratedTypeNames` gains seven names per entity (19 to 26): `Get<T>PageQuery`, `Get<T>PageQueryValidator`,
  `IGet<T>PageGateway`, `IGet<T>PageUseCase`, `Get<T>PageUseCase`, `Get<T>PageProvider` and `<T>PageResponse`. The
  test fakes and test classes are template-model names only and are not reserved. `RestNames` gains
  `getPageEndpointName`. The new segments `Paging` and `Filters` need no `RESERVED_LAYOUT_SEGMENTS` entry.

### D3 — Infra.Persistence

* `Infra.Persistence.Commons.Filters.InMemoryFilter.Matches(FilterCondition, object?)`: `IsNull` and `IsNotNull` test
  absence; every other operator is false on an absent value; `Equal` and `In` use `object.Equals`; `NotEqual` is its
  negation on a present value; the ordering operators use `IComparable.CompareTo` and throw
  `InvalidOperationException` for a string or a type mismatch; `Contains`, `StartsWith` and `EndsWith` are ordinal and
  throw on non-text; a wrong value count throws `InvalidOperationException`.
* The repository's `ConcurrentDictionary` now maps the identifier to a private nested `sealed record Slot(long
  Sequence, <T>Entity Entity)`. `AddAsync` takes `Interlocked.Increment(ref sequence)` before `TryAdd`;
  `FindByIdAsync` reads `slot.Entity`. `FindPageAsync(PageRequest, FilterExpression, CancellationToken)` checks
  cancellation on entry, applies the `AND` filter through a generated `ValueOf(entity, field)` switch (an unknown
  field throws `InvalidOperationException("Unknown filter field.")`), orders by `Sequence` and slices.
  `Get<T>PageProvider` maps the page with `<T>Mapper.ToModel`.
* This refines ADR-104 D4: the store is still an instance-field `ConcurrentDictionary`, but its enumeration order was
  unspecified and a page needs a stable one, so the order is the insertion order. Milestone 8.11 composes sorting with
  this order as the tiebreak. `Slot` is nested, so it needs no reservation. This is the order of `memory`; `efcore`
  orders by the identifier (deviation 8).

### D4 — Web API

* Three shared files in `EntryPoint.WebApi.Commons.Presenters`: `FilterValueKind` (`String`, `Boolean`, `Int32`,
  `Int64`, `Decimal`, `Uuid`, `Date`, `DateTime`), `FilterFieldDefinition(string Name, FilterValueKind Kind,
  IReadOnlyList<FilterOperator> Operators)` and the internal static `FilterParser.Parse(IReadOnlyList<string>?,
  IReadOnlyList<FilterFieldDefinition>, List<FieldViolation>)`. The alias table is rendered from
  `rules/FilterRules.ts`; the parser splits at the first two colons, applies the checks of D1 and parses by kind, with
  at most one violation per filter parameter.
* Per entity, the presenter holds a private static `FilterFields` (model data: name, kind and the allowed operators
  per attribute), `ToPageQuery(string? page, string? size, IReadOnlyList<string>? filter)` and
  `ToPageResponse(PageResult<T>)`. The endpoint's `GetPageAsync` and the `<T>PageResponse` record are new; no new
  `using` is needed, and `WebApiRegistrations`, `WebApiTestHost`, `WebApiExceptionHandler` and the JSON options are
  unchanged.
* The generator side: `rules/PagingRules.ts` (defaults, maximum, keys, texts) and `rules/FilterRules.ts` (the alias to
  operator table, the allowed operators by type, the value kind by type, keys and texts, and
  `disallowedOperatorAlias(type)`, the first alias in table order that the type does not allow: `gt` for `string`,
  `uuid` and `boolean`, `contains` for the ordered types). The transformer renders them into the template models;
  no template makes a decision and the milestone adds no `{% if %}`: optional output uses zero-or-one arrays.

### D5 — Bootstrap

`CoreRegistrations` gains `IGet<T>PageUseCase` and `Get<T>PageUseCase`; `InfraPersistenceRegistrations` gains
`IGet<T>PageGateway` and `Get<T>PageProvider`, both `AddSingleton`. `Program`, the project files and the usings are
unchanged. `CompositionRootTests` asserts both new singletons and gains `Pages<T>sAfterCreatingOne`;
`OpenApiDocumentTests` asserts the `Get<T>Page` operation of `GET /<entities>`.

### D6 — Native probes

Four items were unverified when the design was approved and were probed on the generated output:

* U1: an unregistered use case does not fail at startup. It fails at the first request, when endpoint routing is
  initialized: every route answers `500` with `Body was inferred but the method does not allow inferred body
  parameters`. The endpoint tests and the host register `IGet<T>PageUseCase` for that reason, and the fake gateways of
  the create and get-by-id tests implement `IGet<T>PageGateway`.
* U2: a repeated `filter` binds to `string[]` without any comma split; the endpoint and smoke tests assert it.
* U3: `Assert.Equal([value], condition.Values)` with a collection expression against `IReadOnlyList<object>`
  compiles and compares the boxed elements.
* U4: the OpenAPI parameters are `page` and `size` as `{"type":"string"}` and `filter` as an array of strings;
  the generated-project smoke pins exactly that.

### D7 — Tests

The wallet gains 41 tests (26 to 67): Core 18 (`PageRequestTests` 3, `PageResultTests` 3, `Get<T>PageUseCaseTests`
6, plus the 6 of 8.2), infra-persistence 22 (`InMemoryFilterTests` 9, `Get<T>PageProviderTests` 7, plus 6; the
provider tests insert the second sample first to prove the insertion order), web-api 23 (`Get<T>PageEndpointTests`
12 = 9 fixed + 1 per attribute + 1 when the identifier is not a string, plus 11) and Bootstrap 4 (1 new). A primitives model
passes 178 (72 before): per entity Core +6, infra-persistence +7, web-api +(9 + attributes + 1 for a non-string
identifier) and Bootstrap +1, and the shared Core +6 and infra-persistence +9. The generator side adds
`FilterRules.test.ts` and `PagingRules.test.ts`, extends the name, validator, transformer and producer tests with
whole-object `toEqual`, adds a rejection test per extended `DOTNET020` group and a guard test that the new shared
names are absent from the three framework lists.

### D8 — Reserved names and validation

No new `DOTNET` code. `GENERATED_TYPE_LOCATIONS` gains nine shared names (20 entries): `PageRequest` and
`PageResult` (`Core.Commons.Paging`), `FilterOperator`, `FilterCondition` and `FilterExpression`
(`Core.Commons.Filters`), `FilterValueKind`, `FilterFieldDefinition` and `FilterParser`
(`EntryPoint.WebApi.Commons.Presenters`) and `InMemoryFilter` (`Infra.Persistence.Commons.Filters`); `DOTNET015`,
`DOTNET017` and `DOTNET019` extend automatically. `DOTNET020` groups gain: endpoints `IGet<T>PageUseCase` and
`<T>PageResponse`; endpoint tests `IGet<T>PageGateway`, `IGet<T>PageUseCase` and `Get<T>PageUseCase`; both bootstrap
groups the page use case, gateway and provider. None of the new shared names is in `WebApiTypeNames`,
`ImplicitUsingTypeNames` or `TestFrameworkTypeNames`, so those lists are not regenerated (the build smoke re-derives
them and they still match); no new framework namespace is imported.

### D9 — Files

The manifest grows by 22 templates (59 to 81): 13 for Core (the five shared contracts, the two paging tests and, per
entity, the query, its validator, the gateway, the use case interface, the use case and its test), 4 for
infra-persistence (the filter, the provider and the two tests) and 5 for web-api (the three parser files, the page
response and the endpoint tests). Nine existing goldens change (`WalletRepository`, `WalletPresenter`,
`WalletEndpoints`, `CreateWalletEndpointTests`, `GetWalletByIdEndpointTests`, `CompositionRootTests`,
`OpenApiDocumentTests`, `CoreRegistrations`, `InfraPersistenceRegistrations`); the other 50 are byte-identical.
Dry-run counts are in [Current State](../project/CURRENT-STATE.md#milestone-87-validation).

### D10 — Smokes

`smoke:dotnet` extends its path arrays; the purity and boundary assertions hold unchanged (Core still has no
`Microsoft.` text and imports only Core; `Infra.Persistence` only Core and `System.Collections.Concurrent`;
`EntryPoint.WebApi` no Infra). `smoke:build:dotnet` updates the counts and formulas and still passes the
staleness check of the three type-name lists without regeneration. `smoke:generated-project:dotnet` (ADR-106 D6) goes
from 6 to 9 tests and `WALLET_TEST_COUNT` is 67. The three new tests create, once, two wallets with balances
`7001.25` and `7002.5` and look for them by balance, so they do not depend on the other tests' state: paging and
envelope (the exact five keys in order, creation order, totals, a byte-equal repeat, pages 0, 1 and 2 of size 1),
filtering (identifier `eq`, a `gte` and `lt` range, numeric `eq`, `in`, `ne`, `isnull` on a required attribute) and
invalid input (`page=-1`, `page=abc`, `size=0`, `size=101` and four malformed or disallowed filters, each `400` with
code `400`, the existing message, the exact field and no echo). The OpenAPI test also asserts the `GetWalletPage`
operation and its three query parameters. The duplicate-identifier `500` assertion stays (F1).

### D11 — Hand-offs

* 8.10 (CRUD) reuses the page response and the gateway pattern; it adds update and delete beside the collection read.
* 8.11 (Sorting) composes with the filter and the insertion order of D3 (the tiebreak); until then `sort` is ignored.
* 8.17 (Relational persistence) replaces `InMemoryFilter` with a translation of the same `FilterExpression`; the typed
  values of D2 are what a query builder needs. It generated no order without a `sort`; milestone 8.27 adds one.

### D12 — Release readiness

Milestone 8.7 closes gap X1. Release 3 is not complete: health checks, localization, update and delete, sorting,
uniqueness and `409`, containers, generated CI, relational persistence, soft delete, auditing and the module
boundary gate remain planned.

## Divergences from the Java and NestJS contracts

1. Filter values are typed in Core (`IReadOnlyList<object>`) and parsed in the web API; Java and NestJS carry strings.
2. The value is the rest after the second colon (as NestJS); Java rejects more than three segments.
3. Values are not trimmed.
4. The error field is `filter[i]` (as NestJS); the keys and texts equal Java's.
5. `ne` never matches an absent value (as Java and SQL); NestJS differs.
6. `PageResult` invariants throw the `ArgumentException` family, so a gateway that breaks them is a `500` (a bug,
   never a client error).
7. `page` and `size` are bound as text and parsed by hand so that a bad value is a field-level `400` rather than a
   framework-level one; the cost is that the OpenAPI document shows them as `string` (risk R4).
8. Every page has a stable order, and without a `sort` it depends on the persistence option: `memory` lists by insertion
   and `efcore` by identifier, ascending. Until milestone 8.27 this ADR promised the insertion order for both, but the
   `efcore` query had no `ORDER BY`, so a page could repeat or miss a record
   ([ADR-120](ADR-120-dotnet-relational-persistence.md#page-order)). NestJS with TypeORM also ends with the identifier.
9. Query keys are case-insensitive (the framework default): `Page=0&SIZE=1` is accepted.

## Alternatives rejected

* **Strings in `FilterCondition`**, parsed by the gateway: it pushes parsing into every future gateway and into
  Core's contract (ADR-103 D2).
* **`[FromQuery]` binding of `int` parameters**: it needs `Microsoft.AspNetCore.Mvc`, a new framework namespace the
  three type-name lists would have to cover, and it makes a bad value a framework-level `400`.
* **Reading a page from the dictionary without a sequence**: the enumeration order is unspecified, so two requests
  could disagree.
* **A dedicated module**: the capability is an extension of the existing four modules; `profile.yaml` is unchanged.
* **`OR` and nested groups, escaping and a filter-count limit**: out of scope; the contract is `AND` of simple
  conditions.

## Discrepancies with earlier ADRs

* ADR-104 D4 described the dictionary value as `<T>Entity`; it is now a nested `Slot` (D3).
* ADR-105 D1 and the "nineteen generated names" wording of its reserved-names section become twenty-six per entity; D12
  of ADR-105 (eleven wallet tests, 4 + 2 + 1 for get-by-id) becomes 23 with the page tests (D7).
* ADR-106 D6 described six smoke tests and 26 generated tests; the gate has nine and 67 (D10).

## Consequences and risks

* The wallet example generates 81 files (`build` 6, `core` 32, `infra-persistence` 13, `web-api` 22, `bootstrap`
  8); goldens are 81 files, 22 new and 9 changed. Dry-run counts are in
  [Current State](../project/CURRENT-STATE.md#milestone-87-validation).
* R3: two entities can still generate the same name in different namespaces (for example an entity named
  `GetWalletPageQuery`); the existing `DOTNET015` to `DOTNET020` cover the shared names and the per-entity names of
  one entity, and a cross-entity collision of generated names is accepted as before.
* R4: the OpenAPI document describes `page` and `size` as `string`; the typed schema waits for milestone 8.14.
* The in-memory page is computed by enumerating and filtering every stored record; it is a reference implementation,
  not an index (the relational milestone replaces it).
* A page past the end is `200` with empty items; the envelope carries the totals so a client can tell.
