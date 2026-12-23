# ADR-104 — .NET In-Memory Infra-Persistence

## Status

Accepted — Milestone 8.3. Implements the persistence step [ADR-101](ADR-101-dotnet-as-third-golden-path.md)
assigned to milestone 8.3 and records the places where measuring it refined ADR-102 and ADR-103.

## Context

Milestone 8.2 generates the Core use cases and the gateway ports they call (`ICreate<T>Gateway`,
`IGet<T>ByIdGateway`), but nothing implements those ports. Milestone 8.3 adds the first implementation: an
in-memory persistence adapter in its own project, with no database, container, package or dependency-injection
code. The relational option and the registration of the adapter belong to later milestones (8.4, 8.5 and the
persistence profile option), so every path and name chosen here has to stay stable when they arrive.

## Decision

### D1 — Module, layout and files

A new module `infra-persistence` (requires `core`) generates, per entity, seven files, plus two shared project
files. Namespaces follow [ADR-102](ADR-102-dotnet-solution-skeleton.md)'s `Domains/<Feature>/<Concern>/` layout;
every segment was already reserved.

| Path | Namespace |
| --- | --- |
| `src/main/Infra.Persistence/Infra.Persistence.csproj` | |
| `src/main/Infra.Persistence/Domains/<F>/Models/<T>Entity.cs` | `<Root>.Infra.Persistence.Domains.<F>.Models` |
| `.../Mappers/<T>Mapper.cs` | `...Mappers` |
| `.../Repositories/<T>Repository.cs` | `...Repositories` |
| `.../Providers/Create<T>Provider.cs`, `Get<T>ByIdProvider.cs` | `...Providers` |
| `src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj` | |
| `.../Domains/<F>/Providers/Create<T>ProviderTests.cs`, `Get<T>ByIdProviderTests.cs` | `<Root>.IntegrationTest.Infra.Persistence.Domains.<F>.Providers` |

### D2 — A separate persistence entity

`<T>Entity` is a `public sealed record` with exactly the property lines of the domain record. A separate type
costs one mapper now and keeps the paths and the mapper stable when a relational option adds mapping attributes
or a different shape (the precedent of ADR-081 and ADR-092 for the other Golden Paths).

### D3 — Naming

The store is `<T>Repository`, named for the module's role and not for the technology, so a later relational
implementation can reuse the name and the providers.

### D4 — The in-memory store

The repository holds an instance-field `ConcurrentDictionary<TId, <T>Entity>`, never a static one. A duplicate
identifier makes `TryAdd` fail and the call returns a faulted task carrying `InvalidOperationException("<T>
already exists.")`: nothing is overwritten and no value is echoed. Methods return `Task` through
`Task.FromCanceled`, `Task.FromException` and `Task.FromResult`; there is no `async` without `await`, no
blocking, no `ValueTask`. The cancellation token is checked on entry: a canceled call returns a canceled task and
changes nothing. Records are immutable and the mapper builds new instances. The repository is constructible with
`new`; milestone 8.5 must register it as a singleton.

### D5 — Visibility

Providers, repository and entity are `public sealed`; the mapper is `internal static` and no
`InternalsVisibleTo` is generated. Providers have an explicit constructor and a private readonly field; the
create provider calls `ArgumentNullException.ThrowIfNull(entity)` first. Parameter names match the ports
(`entity`, `id`).

### D6 — Project file

`RootNamespace` and `AssemblyName` are `<Root>.Infra.Persistence`. The only reference is
`<ProjectReference Include="../Core/Core.csproj" />`. The only non-generated `using` outside the project's own
and Core's namespaces is `System.Collections.Concurrent` (in the repository).

### D7 — Tests

`IntegrationTest.Infra.Persistence` uses xunit.v3 on the Microsoft Testing Platform (`OutputType` `Exe`) and
references `xunit.v3` and `Infra.Persistence` only (Core arrives transitively). Six fixed-literal tests per
entity: create stores the entity through the repository, rejects an identifier already stored, stores nothing
when canceled; get-by-id returns the stored entity, returns null for an unknown identifier (empty repository),
throws when canceled (`new CancellationToken(canceled: true)` and `Assert.ThrowsAnyAsync`). Totals: wallet 12
(6 unit, 6 integration), primitives 41. The tests avoid the defects of the reference tests: no blocking or
`Task.Run`, no finalizers, no conversion through the host time zone in the mapper.

### D8 — Reserved names

* New `DOTNET019` (path `entities[i].name`), emitted in the entity-name validation after `DOTNET016` and before
  `DOTNET008`, one issue per colliding name in generated-name order: a root-namespace segment equals a type the
  entity generates (ten Core names and five Infra names). Skipped when the root is absent or invalid or the
  entity's type name is invalid. The message names the type with its namespace relative to the root, the
  colliding segment and the root namespace. It closes a gap left by milestone 8.2: a root such as
  `io.createWalletCommand` already failed to compile with `CS0118`.
* `DOTNET018` is extended: the records that declare a property for an attribute are now `Create<T>Command`,
  `Get<T>ByIdQuery` (identifier only) and `<T>Entity`.
* Proved safe and therefore not rejected (78 of 78 tests on the probe solution): entities named `WalletEntity`,
  `WalletMapper`, `WalletRepository`, `CreateWalletProvider` or `GetWalletByIdProvider` beside `Wallet`, and
  attributes named `model`, `entity`, `entities`, `repository`, `toEntity`, `toModel`, `addAsync` or `found`.
* [ADR-136](ADR-136-dotnet-compilable-names.md) extends `DOTNET019` to `<T>Tombstone` and to a `plural` equal to a
  generated type.

### D9 — Templates decide nothing

The transformer supplies every expression: `toEntityValue` (`model.X`), `toModelValue` (`entity.X`), the
identifier's `entityValue` (`entity.Id`) and the `alreadyExistsMessage`. The only template conditional of the
pack remains the one in the solution file template.

### D10 — One naming source

`naming/GeneratedTypeNames.ts` is used by the transformer and by the validator (`DOTNET018`, `DOTNET019`), so a
generated type name is declared once.

### D11 — No registration code

No dependency-injection registration (`AddInfraPersistence`) is generated; it belongs to milestone 8.5.

## Refinements to earlier ADRs

* [ADR-101](ADR-101-dotnet-as-third-golden-path.md) assigned the in-memory persistence to this milestone; its
  status points here.
* `DOTNET018` (ADR-103) is extended; `DOTNET019` is new.
* [ADR-103](ADR-103-dotnet-core-use-cases-and-unit-tests.md) D8 is refined: tests now run whenever a
  test-owning module is selected, and the selections test's timeout grows from 8 to 12 times the base. The
  selections are `[build]`, `[build, core]` and `[build, core, infra-persistence]`.
* The rejected set grows by roots with a segment equal to any of the fifteen generated names (the ten Core names
  already failed to compile) and by attributes whose property equals `<T>Entity`.
* `Directory.Packages.props` keeps `xunit.v3` 4.0.4 as its only entry; no CI workflow and no smoke support file
  changes.

## Alternatives rejected

* **No persistence entity** (the repository stores the domain record): saves one type and a mapper, and costs
  every later persistence shape a breaking change.
* **`InMemory*` naming**: names the technology, not the role.
* **`Dictionary` with a lock**: more code for the same guarantee than `ConcurrentDictionary`.
* **Overwrite on a duplicate identifier**: hides a conflict.
* **`ValueTask`**: no allocation concern here, and it complicates the ports' contract.
* **A public mapper with `InternalsVisibleTo`**: widens the assembly surface for tests that can go through the
  providers.
* **A DI extension in this milestone**: belongs to 8.5.
* **A static store**: shared state across tests and hosts.
* **A second "unknown" sample value** for the get-by-id test: the empty repository already proves it.

## Consequences

* The wallet example generates 34 files (`build` 6, `core` 19, `infra-persistence` 9; `--module
  infra-persistence` alone yields 28 because it selects `core` too); goldens are 34 files, nine new and one changed
  (`wallet-service.slnx`).
* Hand-offs: a duplicate identifier surfaces as an `InvalidOperationException` (a 500 once exposed) until
  milestone 8.4 or the uniqueness work maps it; milestone 8.5 must register the repository as a singleton.
* `unique`, `uniqueGroups` and `audited` are accepted and not rendered.
* Measured values, counts and smoke results are recorded in
  [Current State](../project/CURRENT-STATE.md#milestone-83-validation).
