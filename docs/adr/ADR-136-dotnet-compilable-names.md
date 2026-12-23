# ADR-136: .NET names that compile

## Status

Accepted. Milestone 8.31 implements it. It extends the name rules of [ADR-104](ADR-104-dotnet-in-memory-infra-persistence.md) (D8), [ADR-134](ADR-134-dotnet-relationship-naming-and-mapping.md) and [ADR-135](ADR-135-dotnet-relationship-rules.md#rejected-names).

## Context

The validator accepted names that gave a project that does not compile. Each milestone found some of them by trying candidates. A name of the model can take a name away from the generated C# in three ways:

- **A namespace hides a type or a namespace.** C# looks up the first word of a name from the inner namespace out. In `Io.Acme.System`, the name `System.Net.Http.HttpMethod` starts at `Io.Acme.System`. The same happens to names that start with the root itself: under the root `core.acme`, the name `Core.Acme.Core.Commons` starts at `Core.Acme.Core`.
- **Two types have one name** in a file that sees both, or a type has the name of a visible namespace.
- **Two members have one name** in a generated type.

## Decision

### Qualified names start with `global::`

Every qualified name in the body of a generated file starts with `global::` (21 lines of 10 templates). The roots `io.acme.system`, `com.microsoft.app`, `core.acme` (first segment equal to a layout segment), `io.acme.io` (first segment repeated) and `clients.acme` with an entity `Client` (first segment equal to a feature) now compile. The behavior of the generated code does not change.

### Other names are rejected

No code is new. Every message added here says what conflicts and which value to change.

| Code | Rejected | When |
| --- | --- | --- |
| `DOTNET003` | an entity named like the first segment of a namespace of a referenced package: `System`, `Microsoft`, `Xunit`, `Mono`, `Polyfills`, `MessagePack`, `Nerdbank`, `Windows` | always |
| `DOTNET003` | an entity named `Database`, `Npgsql`, `NpgsqlTypes`, `SQLitePCL`, `JetBrains` or `FxResources` | only `efcore` fails |
| `DOTNET013` | an entity named `Equals`, `GetHashCode`, `EqualityContract`, `PrintMembers` or `ToString` | always |
| `DOTNET013` | an entity named `CreatedAt` or `UpdatedAt` | that entity is audited |
| `DOTNET013` | an attribute `deletedAt` or `deletionScope` | always |
| `DOTNET013` | an attribute `createdAt` or `updatedAt` | its entity is audited |
| `DOTNET014` | an attribute `<x>Provided` next to an attribute `<x>` that is not the identifier | always |
| `DOTNET015` | an entity named `HealthEndpointTests` | always |
| `DOTNET015` | an entity named `EfCoreTestDatabase` | only `efcore` fails |
| `DOTNET015` | an entity named `IClock` or `FixedClock` | the entity or a direct parent is audited |
| `DOTNET015` | an entity named like a type of an entity it has a relationship with, see below | the relationship exists |
| `DOTNET017` | a root segment or a `plural` equal to `JsonPropertyNameAttribute` | always |
| `DOTNET017` | a root segment or a `plural` equal to `JsonConverterAttribute` | for a `plural`, some attribute is a `datetime` |
| `DOTNET017` | a root segment or a `plural` equal to `JsonIgnoreAttribute` | some entity has a value besides its identifier |
| `DOTNET017` | a root segment or a `plural` equal to `IClock` | some entity is audited |
| `DOTNET017` | a root segment equal to one of 20 types that the `efcore` code refers to, such as `DbContext`, `IConfiguration` or `ServiceProvider`; as a `plural`, only `DbException`, `DbUpdateException`, `EfCoreTestDatabase` and `Expression` | only `efcore` fails |
| `DOTNET019` | a root segment equal to `<Entity>Tombstone`; a `plural` equal to a type that any entity or relationship generates, except `<Entity>Endpoints`, which compiles | always |
| `DOTNET020` | an entity named `IHttpClientFactory`, `IHttpMessageHandlerFactory`, `HttpClientFactoryExtensions` or `HttpMessageHandlerFactoryExtensions` | always |
| `DOTNET020` | an entity named `EntityFrameworkServiceCollectionExtensions`, `NpgsqlServiceCollectionExtensions` or `SqliteServiceCollectionExtensions` | only `efcore` fails |
| `DOTNET022` | two entities that derive the same read operation, such as `Order` and `DeletedOrder`: both generate `GetDeletedOrderByIdUseCase` and 11 other types | always |

- **Rules, not lists, where the name is generated.** `GeneratedTypeNames.ts` gives the types; only the names of the frameworks and of shared types are lists, in `ReservedNames.ts`.
- **Relationships.** The code of a relationship imports the queries, the use cases and the tombstone of both ends, and its tests import the providers of the parent and are declared beside the use case tests of the child. An entity at one end is rejected when it has the name of such a type of the other end: 35 types of a parent, without its own relationships. `OrderMapper`, `OrderResponse` or `CreateOrderCommand` stay valid, and so does every type name of an entity that no relationship joins to it. `FakeUseCases`, and for the child also `FakeUseCase`, are types that those tests declare.
- **Both persistence options reject the same names.** A name marked "only `efcore` fails" compiles with `memory`, and the message says so. The model stays valid when the option changes, as in [ADR-135](ADR-135-dotnet-relationship-rules.md#rejected-names).
- **Names that compile stay accepted**, apart from those. That is why several rows have a condition.

### Two gates keep the rules complete

A name can only change how the generated code compiles if the code contains it, or contains it without `Attribute`. So the generated source is the list of candidates, and nobody has to keep one:

1. **Segments**, in `smoke:build:dotnet`. For a model with and without relationships, with `memory` and `efcore`, every candidate that the validator accepts is declared as a segment of the root and as a feature, and the project is built once. An accepted name that conflicts fails the build.
2. **Entity names**, in `tests/integration/DotNetNames.integration.test.ts`, without the SDK. For five positions of an entity among related ones, every generated type and namespace that a file sees next to the entity must be rejected as its name.

The second gate does not know the framework: a public type of an imported namespace, or the first segment of a namespace of a package, can become a conflict when a package is upgraded or a template imports a new namespace. The gate fails for a new `using` next to an entity. A package upgrade needs the [manual audit](../project/QUALITY-GATES.md#audit-of-framework-names).

## Consequences

- Every generated .NET project changes, in 4 to 18 files of the goldens, by the `global::` prefix only.
- Some models that work today are rejected: with `memory`, the names marked "only `efcore` fails". `Database` is the one that a user would choose.
- The validator does not know the selected modules. A partial selection that never generates the file with the conflict is rejected too, as by the earlier rules.
- The Java and NestJS Golden Paths have no such rule and the same defect; the [ROADMAP](../../ROADMAP.md) records it.

## Alternatives rejected

- **Rejecting `System`, `Microsoft` and the other root segments**: it refuses likely names, and models that compile today with `efcore`.
- **`using` directives in place of qualified names**: they do not help names that start with the root, and each import can make another name ambiguous.
- **Passing the persistence option to the validator**: changing the option could then make a model invalid.
- **Renaming the namespace `Infra.Persistence.Database`**: it would change every `efcore` project for one entity name.
- **Rejecting every generated type name in every position**: simpler, but it rejects models that compile.
