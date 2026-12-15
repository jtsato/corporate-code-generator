# .NET Reference Architecture

This document analyzes the hand-written ASP.NET Core reference projects that will seed a .NET
Golden Path, the same way [NestJS Reference Architecture](NESTJS-REFERENCE-ARCHITECTURE.md) analyzed
the NestJS reference and [Extended Reference Architecture](EXTENDED-REFERENCE-ARCHITECTURE.md)
analyzed the Java Wallet Service. It is a source-project analysis, not the architecture of the
generator or of generated output, and it is not a claim that a .NET Golden Path exists. Decisions
derived from it will be recorded in the ADR that schedules the .NET Golden Path; until then, every
"proposed" item below is a recommendation, not an accepted decision.

## Scope

Four services by the same author, built on one recurring solution layout. None is used as a
feature-complete application to copy: like the Java and NestJS references, their value is the
architecture they share, and where they disagree with each other or with the generator's existing
contract, this document says which side the generator should take.

## Source projects

Held in a local workspace outside this repository and not vendored into it.

| Project | Persistence adapter | Domain content |
| --- | --- | --- |
| `fms-transaction-api-netcore` | PostgreSQL through Dapper and Npgsql | register a transaction |
| `fms-balance-api-netcore` | MongoDB | none: the `Domains` folders are empty; it confirms the shared `Commons` layer and solution layout only |
| `properties-api-netcore` | MongoDB | get a property by UUID; search properties with filtering, sorting and paging |
| `querystring-composer-api-netcore` | MongoDB, plus an outbound HTTP client | clients, query strings and query structures |

`fms-transaction-api-netcore` is the primary reference, because it is the only relational one and
both existing Golden Paths are relational. The others are used to confirm which conventions are
deliberate (they recur across projects) and which are incidental.

## Target platform decisions already taken

Two choices were made by the repository owner before this analysis and are inputs to it, not
outputs:

* **.NET 10**, the current LTS release. All four references already target `net10.0`. The target
  framework is a technology-adapter value, so a later profile targeting a newer release is a version
  change, not a redesign. The comparison with newer releases and their support windows belongs in the
  ADR, with its sources and date.
* **NuGet Central Package Management.** Package versions are declared once, in a root
  `Directory.Packages.props` with `ManagePackageVersionsCentrally` set to `true`, and every
  `PackageReference` in a project file omits `Version`. All four references already do this. In
  generator terms the version catalog is owned by the technology adapter, rendered by the `build`
  module, and pinned to exact versions so generation stays deterministic. The pinned package versions
  and the pinned SDK version will be recorded in [Current State](../project/CURRENT-STATE.md), not
  here.

## Analysis methodology

Conventions are classified, per ADR-011 and ADR-057's discipline, as belonging to Application Model,
Profile, Module, Technology Adapter, Rule, Transformer, or Template — not copied automatically into
generator output. Each bullet names its classification in bold. Sections follow the references' own
project split.

## Architectural inventory

One solution, projects split into production and test trees:

```text
global.json
Directory.Packages.props
<name>.sln
src/main/Core
src/main/EntryPoint.WebApi
src/main/Infra.<Technology>          Infra.PostgreSql, Infra.MongoDB, Infra.HttpClient
src/test/UnitTest.Core
src/test/IntegrationTest.EntryPoint.WebApi
src/test/IntegrationTest.Infra.<Technology>
```

Project references point inward:

```text
EntryPoint.WebApi -> Core, Infra.<Technology>
Infra.<Technology> -> Core
Core              -> FluentValidation, Newtonsoft.Json.Schema (plus F23.StringSimilarity in querystring);
                     no ASP.NET Core, no data access
```

The project graph prevents cycles and makes a layering violation require an explicit `.csproj` edit,
but nothing prevents someone from adding a package or project reference; it is a stronger boundary
than folder convention, not an enforced architecture test.

Inside each project the layout is concern-first, feature-second: `Commons/` holds shared
infrastructure and `Domains/<Feature>/` holds one folder per concern (`Commands`, `Query`, `Models`,
`Gateways`, `UseCases` in Core, with querystring keeping use-case interfaces in a sibling
`Interfaces/` folder; `EntryPoints`, `Models`, `Presenters` in the web project; `Providers`,
`Mappers`, `Models`, `Repositories` in Infra). That is the same shape as the Java multi-module Golden
Path, so the physical project split is the natural module boundary — **Profile** (module set) and
**Module** (one per project).

**Proposed:** one generator module per production project plus `build`, each module also owning its
test project. Module names and whether a separate composition-root module exists are open decisions.

## Core and domain patterns

* **Domain models** are classes with `init`-only properties in the primary reference (`set` in
  querystring), hand-written value equality, and no persistence or serialization attributes —
  **Application Model**, already covered by the IR. The equality and `ToString` boilerplate is a
  **Template** concern; `record` types would remove most of it (open decision).
* **Enumerated values** use a smart-enum base class (`Enumeration<T>`, e.g. `Status.Active`,
  `Type.Credit`) looked up by name. The IR has no enumeration primitive today — an **Application
  Model** gap, out of scope for an initial slice.
* **Each use case owns** a command (writes) or query (reads), an `internal sealed` FluentValidation
  validator, an `I<Action>UseCase` interface, its implementation, and an `I<Action>Gateway` port with a
  single `ExecuteAsync` method. One use case is several artifacts — **Module** (`core`) plus **Rule**
  (which artifacts a use case requires), the same classification as the NestJS reference.
* **Commands validate themselves**: the constructor calls `ValidateAndThrow(this)`, so an invalid
  command cannot be constructed; messages are resource keys (`ValidationTransactionAmountIsNotDecimal`),
  localized in the web project — **Rule**. Commands carry raw `string` inputs and the use case parses
  them (`decimal.Parse(command.Amount, CultureInfo.InvariantCulture)`), which lets validation report a
  bad number as a field error rather than a binding failure. Whether generated commands keep raw
  strings is an open decision; either way the semantic-to-C# type resolution belongs to the
  **Technology Adapter**, never to a template. FluentValidation in Core is also an open decision: it
  is the one third-party dependency of the references' Core, where ADR-057 kept the NestJS Core
  framework-free.
* **A clock port** (`IGetDateTime`) drives `CreatedAt`/`UpdatedAt` — the equivalent of Java's
  `GetLocalDateTime` and the NestJS clock port, so the existing auditing capability's natural
  **Technology Adapter**. Its implementation returns `DateTime.Now` (see defects).
* **Domain exception hierarchy**: `CoreException` carrying message-key parameters, with
  `InvalidArgumentException`, `NotFoundException`, `UniqueConstraintException`,
  `ParentConstraintException`, `AccessDeniedException`, `ServiceUnavailableException` — **Rule**,
  reusable for the existing validation, not-found and uniqueness capabilities.
* **Guard clauses** through a static `ArgumentValidator.CheckNull(value, name)` in constructors —
  **Template** convention; .NET's own `ArgumentNullException.ThrowIfNull` covers the same need without
  a helper.
* **Paging types** (`PageRequest`, `Sort`, `Order`, `Direction`, `Page<T>`, `Pageable`) live in
  `Core/Commons/Paging`, technology-neutral — **Module** (`core`), matching the Java and NestJS
  page-request and page-result models.

## Infra and persistence patterns

* **Mapper boundary**: a static `<Entity>Mapper` with `ToModel`/`ToEntity` converts between the domain
  model and a separate persistence entity annotated with `[Table]`/`[Column]`, converting timestamps to
  UTC on the way in and to local time on the way out. Same **Rule** as ADR-057's mapper boundary;
  keep the boundary, not the local-time conversion.
* **Providers** implement the Core gateways (`RegisterTransactionProvider : IRegisterTransactionGateway`)
  and run inside a unit of work — **Module** (`infra-persistence`), one provider per gateway.
* **Generic repository**: `Repository<T> where T : Entity` builds its SQL once per entity type from the
  `[Table]`/`[Column]` attributes (`DapperSqlHelper.BuildTemplate<T>()`) and exposes add, get-by-id,
  get-one, paged find with `FilterDefinition`s, update and remove. The base `Entity` hard-codes a
  `long Id` key, which conflicts with the model's typed identifiers (for example `uuid`) — **Technology
  Adapter** with `infra-persistence` **Module** content; not reusable as written (see defects).
* **Unit of work**: `UnitOfWork` owns the connection and transaction, exposes one repository property
  per entity, and hands out a read connection or a writable one (writes fail outside a transaction).
  Every transaction is opened `IsolationLevel.Serializable`, and the async entry points run the work
  through `Task.Run` and block on it with `GetAwaiter().GetResult()` — **Technology Adapter**; the
  model is an open decision and both behaviors are listed as defects.
* **Data access technology**: Dapper with `Dapper.SqlBuilder` and Npgsql; a `PostgreSqlHealthCheck`
  backs readiness; the connection string comes from `DB_CONNECTION_STRING` — **Technology Adapter**.
* **Schema management**: none in production code. The test database is created by an init SQL script
  mounted into the test compose file; there are no migrations — open decision.

The Dapper approach is the largest open decision for the Golden Path. It is the author's established
pattern and keeps SQL visible, but every filter, sort and paging behavior the generator already
guarantees on the other paths would have to be produced as generated SQL and tested as such — and the
references' generic repository has defects in exactly those paths. EF Core would supply parameterized
filtering, ordering and paging, and migrations, at the cost of departing from the references.

## EntryPoint.WebApi and REST patterns

* **Three-part entrypoint**: an `[ApiController]` class named `<Action>ApiMethod` carries routing,
  content types and Swagger annotations and delegates to an attribute-free `<Action>Controller`
  (behind an `I<Action>Controller` interface), which builds the command, calls the use case, maps the
  result with a static `<Entity>Presenter.Of(...)`, and returns through
  `ResponseBuilder.BuildResponse(status, payload)`. This is the NestJS reference's
  controller/decorated-wrapper split, with the same purpose (test the delegation without the
  framework) and the same cost (two classes per endpoint) — **Rule** to decide deliberately, not to
  inherit by default.
* **Routes** are versioned resource collections (`v1/transactions`, `v1/properties`), grouped by
  `ApiExplorerSettings(GroupName = ...)` — **Rule** and **Transformer** (derived from the entity), with
  the version prefix a **Profile** value.
* **Error body**: `ResponseStatus { code, message, fields[] }`, the same shape the Java Golden Path
  generates (`ResponseStatus(int code, String message, List<Field> fields)`), except that the .NET
  `Field` also carries the rejected value. One `ExceptionHandlerFilterAttribute` routes exceptions to
  `ExceptionHandler`, which maps domain exceptions to a status and a localized message; model-binding
  failures go through a `HandleInvalidModelStateActionFilterAttribute`, with ASP.NET Core's automatic
  400 suppressed — **Module** content. The status mapping must follow the generator's contract, not
  the reference's.
* **Localization**: messages in `Resources/Messages.resx` with culture variants and a
  `Messages.Designer.cs` accessor produced by Visual Studio's design-time `ResXFileCodeGenerator`, not
  by `dotnet build`; an action filter selects the culture from `Accept-Language` among `en-US` and
  `pt-BR` — **Module** content for the existing English/Portuguese capability. Neither the resource
  mechanism nor the selection filter is reusable as written.
* **OpenAPI**: Swashbuckle with annotations, an `X-Api-Key` security scheme declared but not enforced,
  operation filters documenting `Accept-Language` and `X-Correlation-Id`, and Swagger UI enabled only in
  `Development` and `Staging` — **Technology Adapter** (library) and **Template** (annotations).
* **JSON**: `System.Text.Json` with camel-case naming — **Template** convention in the composition
  root.

## Composition root

`DependencyInjector.ConfigureServices` registers shared, entrypoint, Core and infrastructure services
in four explicit groups, and `Program.Main` builds the host. Both live in `EntryPoint.WebApi`, which is
why that project references the Infra project: the delivery layer is also the composition root. If the
generator keeps that layout, the web module must require `infra-persistence`, which is the
module-selection problem ADR-081 fixed for NestJS by moving wiring into `bootstrap`, and which ADR-015
avoided for Java with a separate `configuration` module. Parity argues for a separate host module
unless the ADR states a reason not to. Either way the registrations are model-derived and belong to a
**Transformer**.

The references also register an `IServiceResolver` that records singleton lifetimes and resolves
services on demand — a service locator over the container. It hides dependencies from constructors
and is not proposed for generation.

## Cross-cutting capabilities observed

Present in the references and already delivered by the generator on another path, so directly
mappable: liveness and readiness at `/health-check/live` and `/health-check/ready` (the exact paths the
NestJS path generates), CORS from configuration that allows no origin while `Cors:AllowedOrigins` is
empty, English/Portuguese messages, auditing timestamps through a clock port, paging, environment-based
configuration, container packaging and CI.

Present in the references and not yet a generator capability: correlation-id propagation
(`X-Correlation-Id` header filter), HTTP request logging that skips health checks, Brotli/Gzip
response compression, a hard-coded path base per service, and JSON-schema validation in Core. Each
would need its own milestone and is not part of an initial slice.

Not present in the references: soft delete and restore, verified relational (Dapper) sorting — the
MongoDB references do have tested sorting — uniqueness checks beyond a declared exception type,
optimistic locking, enforced authentication, and an architecture-test suite.

## Build, packaging and repository conventions

* **`global.json`** pins the SDK — **Technology Adapter** value rendered by `build`. The references
  disagree: `fms-transaction` pins `10.0.301` with `rollForward: latestFeature` and prereleases
  disallowed; the other three pin `10.0.100` with `latestMajor`, and two of those allow prereleases,
  so the SDK that builds them depends on the machine. **Proposed:** an adapter-declared SDK version with
  prereleases disallowed; whether `rollForward` is `latestFeature` or the stricter `latestPatch` is an
  open decision.
* **Project files** each repeat `TargetFramework`, `Nullable` and `ImplicitUsings`. **Proposed:** a
  generated `Directory.Build.props` for shared properties, alongside `Directory.Packages.props`, so the
  target framework is declared once — **Technology Adapter** values rendered by `build`.
* **`Nullable` and `ImplicitUsings` are disabled** in every project. That is the author's style;
  enabling nullable reference types in generated code is an open decision, chosen once for the profile.
* **Solution file**: the references use `.sln`, which needs a GUID per project. Any GUID the generator
  renders (solution entries, `UserSecretsId`) must be derived deterministically from declared inputs,
  never from `Guid.NewGuid()`. The XML `.slnx` format has no project GUIDs, which makes it simpler to
  render deterministically — open decision.
* **Container**: a multi-stage `Dockerfile` that restores against the copied project files first for
  layer caching, publishes in Release, and runs as the non-root `app` user that the official .NET
  images ship, on port 8000, with diagnostics disabled. A `docker-compose.yml` runs the service with its
  database — **Module** (`build`), mirroring the existing container packaging capability.
* **Workflows**: every project has `continuous-integration.yml` (restore, build, run each test project
  — three in `fms-transaction`, four in querystring — then start the compose stack and probe liveness
  and readiness), `sonar-analysis.yml` and `mutation-testing.yml` (Stryker.NET). Transaction,
  properties and querystring also have a C4 `diagrams-generation.yml`, and properties has two
  `likec4-*` workflows. Actions are pinned by commit SHA with the tag in a comment, as the generator
  already does — **Module** (`build`) for CI; the diagram and Sonar workflows are the author's own
  tooling, not generated-output requirements.
* **Scripts**: `run.cmd` and `clean.cmd` for local use. Windows-only; not proposed for generation.

## Testing strategy

* **Frameworks**: xunit.v3, Moq and coverlet, all versioned through Central Package Management —
  **Technology Adapter** values.
* **Unit tests** (`UnitTest.Core`) mock gateways and the clock with Moq, verify every setup on dispose,
  follow Arrange/Act/Assert, and name each test with a `DisplayName` that a convention test
  (`TestCaseDisplayNameComplianceTest`) checks against the method name — **Module** (`core` test
  project) and **Template**.
* **Web integration tests** exercise each `ApiMethod` and `Controller` and the shared filters, with
  culture fixtures for both languages — **Module** and **Template**.
* **Persistence integration tests** run against a real PostgreSQL started from a test-local
  `docker-compose.yml` through FluentDocker, gated by `SHOULD_START_CONTAINER_ON_TEST`, seeded by an
  init SQL script, and configured by `test-local.settings.json` or `test-pipeline.settings.json`. The
  Java path uses Testcontainers for the same purpose; Testcontainers for .NET is the closer equivalent
  and avoids a compose file per test project — open decision.
* **Mutation testing**: a Stryker.NET configuration per test project. As with NestJS, the references'
  own coverage exclusions and mutation thresholds are authoring choices, not generated-output
  requirements.

## Defects and inconsistencies not to inherit

Found by reading the references. The generator must not reproduce them, and the ADR should cite this
list.

1. **Culture leaks across requests in the fms projects.** `fms-transaction` and `fms-balance` assign
   `CultureInfo.DefaultThreadCurrentCulture`, a process-wide default, on every request; `properties` and
   `querystring` assign the per-request `CurrentCulture`/`CurrentUICulture` instead. In all four,
   `IExceptionHandler.MessageFormatter` reads `CultureInfo.DefaultThreadCurrentCulture` explicitly,
   which is where the leak surfaces in the fms projects. All four compare the whole `Accept-Language`
   header against the supported list, so a normal browser header such as `pt-BR,pt;q=0.9` falls back to
   English. The three MongoDB references also parse filter dates with
   `DateTime.Parse(value, CultureInfo.DefaultThreadCurrentCulture)`, so how a filter value is read
   depends on the request's language. The generator already has explicit locale policies — ADR-067 for
   Java and ADR-088 for NestJS. ADR-088 deliberately implemented its policy as a pure, unit-tested
   negotiation function rather than library configuration; the .NET path should do the same and plug
   it into request localization through a custom `RequestCultureProvider`. Whether the stock
   `AcceptLanguageHeaderRequestCultureProvider` already matches that policy (malformed quality values,
   `q=0`, regional tags collapsing to their base language) has not been verified.
2. **The generic repository's query paths are broken or fragile.** `GetOneAsync` and `FindAsync` build
   their `WHERE` clauses with LINQ `Aggregate` without a seed, which throws `InvalidOperationException`
   on an empty filter list, so their "no filter" branches are unreachable. `FindAsync`'s `ORDER BY`
   emits `@Property` instead of mapped column names; the only call, in the persistence test fixture,
   filters by `Id` with the default sort, so `ORDER BY @Id` binds to the filter's own parameter, sorts
   by a constant, and passes by coincidence. `order.Property` is interpolated into SQL text unescaped,
   protected only by the web project's caller-side allowlist (`OrderByHelper.Sanitize`), so it is an
   injection surface unless sort fields come from a model-derived allowlist. Filter parameters are keyed
   by property name, so two filters on one property (a range) collide.
3. **Bound parameters are escaped as if they were literals.** `CleanParameter` doubles single quotes in
   string values that are then passed as bound parameters, so a search for `O'Brien` looks for
   `O''Brien`.
4. **The unit of work serializes and blocks.** Every transaction uses `IsolationLevel.Serializable`, and
   the async methods wrap synchronous execution in `Task.Run` around
   `method().GetAwaiter().GetResult()`, which ties up a thread-pool thread per transaction.
5. **Status mapping and error details.** `UniqueConstraintException` maps to 400 where both existing
   Golden Paths return 409. `AccessDeniedException` maps to 401, where HTTP semantics call for 403 for
   an authenticated but unauthorized caller; neither Golden Path generates access-denied handling yet.
   `ServiceUnavailableException` has no mapping and falls through to 500 rather than 503. Field errors
   echo the rejected value (`failure.AttemptedValue`) back to the client, which the Java `Field
   {name, message}` does not.
6. **Unvalidated JWT claims.** `properties` and `querystring` register a global `GetUserActionFilter`
   that reads claims with `JwtSecurityTokenHandler.ReadToken`, which parses a token without validating
   its signature, issuer or lifetime, and no `AddAuthentication` exists. Any caller can supply any
   identity. Security-relevant: this pattern must not be generated, and authentication remains a
   capability the generator does not provide.
7. **Hard-coded service identity.** Every reference hard-codes its path base in `Program.cs`: both fms
   services use `/api/transactions-search` (in the balance service, plainly carried over), properties
   uses `/api/properties-search`, and querystring `/api/querystring-composer`; Swagger routes follow.
   Path bases, titles and routes must be derived from the model.
8. **Host time-zone dependence.** `GetDateTime.Now()` returns `DateTime.Now`, the mapper converts back
   with `ToLocalTime()`, and the compose file sets `TZ: America/Sao_Paulo`, so stored and returned
   timestamps depend on the host's zone. `DateTimeOffset` and a UTC clock remove the dependence.
9. **Container configuration drift.** The `Dockerfile` listens on port 8000, but the compose file
   overrides `ASPNETCORE_URLS` to port 80 and maps `8088:80`. The test compose uses `postgres:10.5`, the
   application compose `postgres:11.22-bullseye`, both beside an unpinned `edoburu/pgbouncer:latest`.
10. **Unneeded finalizers.** Repositories, the unit of work and test classes declare finalizers
    (`~UnitOfWork()`) with no unmanaged resources to release, which only costs the garbage collector.
11. **Build workarounds.** CI pre-creates satellite-assembly folders to avoid an MSB3026 copy error, and
    both CI and the `Dockerfile` restore with `--force --no-cache` on every run. Neither belongs in
    generated output; if the copy error reproduces in a generated project, it gets its own fix.
12. **`global.json` drift** between the four projects, described above.

## Semantic type mapping

[Solution Specification §12](../SOLUTION-SPECIFICATION.md) already gives a C# column in its example
primitive type table, aligned with the Java mapping (`LocalDate`, `OffsetDateTime`): `string`, `bool`,
`int`, `long`, `decimal`, `Guid`, `DateOnly`, `DateTimeOffset`. The .NET technology adapter should
adopt it, and the ADR should make it binding. The references use `DateTime` with manual UTC and local conversion in
mappers; following the specification removes that conversion and defect 8. Optional value-type
attributes (`int?`, `decimal?`, `DateOnly?`) need a rule whatever the nullable-reference-types decision
is.

## Comparison with the existing Golden Paths

| Concept | Java Golden Path | NestJS Golden Path | .NET references |
| --- | --- | --- | --- |
| Layering | Maven modules | Folder layers in one package | Projects in one solution |
| Core purity | Spring-free Core module | No NestJS imports in `core` | Core depends on FluentValidation and Newtonsoft.Json.Schema |
| Use-case shape | Command/query, use case, gateway | Same | Same, plus self-validating commands |
| Persistence mapping | JPA entity and mapper | Persistence model and mapper | Attribute-mapped entity and static mapper |
| Data access | Spring Data JPA and Querydsl | In-memory or TypeORM | Dapper over Npgsql, or MongoDB driver |
| DI wiring | `@Configuration` beans in `configuration` | `@Module` providers in `bootstrap` | `DependencyInjector` in the web project |
| Error body | `ResponseStatus {code, message, fields}` | Response envelope and filters | `ResponseStatus {code, message, fields}`, fields also carry the value |
| Health | Actuator | `/health-check/live`, `/ready` | `/health-check/live`, `/ready` |
| Dependency versions | Maven parent POM properties | `package.json` | Central Package Management |
| Boundary guardrail | ArchUnit | Generated ESLint zones | Project references only |

## Open decisions for the ADR

1. Data access: Dapper with generated SQL, or EF Core.
2. Schema management: init SQL scripts, EF Core migrations, or a migration tool.
3. Identifier type: how typed model identifiers (`uuid`, `int64`, …) replace the references'
   hard-coded `long Id`.
4. Unit-of-work model: transaction isolation level and fully asynchronous execution.
5. Commands: raw strings validated then parsed, or typed values.
6. Whether Core may depend on FluentValidation, the core-purity question ADR-057 answered for NestJS.
7. Entrypoint shape: the `ApiMethod`/`Controller` split, one controller class per endpoint, or Minimal
   APIs.
8. Module names, and whether the composition root is a separate host module (`bootstrap` or
   `configuration`) or stays in the web project.
9. Error handling: keep `ResponseStatus {code, message, fields}` for Java parity or adopt
   `ProblemDetails`; whether `fields[].value` is echoed; and whether handling is an MVC exception filter,
   which misses exceptions raised outside MVC, or `IExceptionHandler`/`UseExceptionHandler` middleware.
10. Localization resources: render the designer accessor, use `IStringLocalizer`, or another catalog
    format.
11. Domain models as classes or `record` types.
12. Nullable reference types on or off, and the rule for optional value-type attributes.
13. `.sln` or `.slnx`.
14. `global.json` `rollForward`: `latestFeature` or `latestPatch`.
15. Restore reproducibility: NuGet lock files, `CentralPackageTransitivePinningEnabled`, and NuGet audit.
16. OpenAPI: Swashbuckle, as the references use, or ASP.NET Core's built-in OpenAPI document generation.
17. Persistence tests: FluentDocker with compose, or Testcontainers for .NET.
18. Whether an architecture-test suite is generated, as ArchUnit is on the Java path.

## Conclusion

The references share a consistent Clean Architecture whose use-case, gateway, provider, mapper and
presenter shapes match the Java Golden Path closely — down to the `ResponseStatus` error body — so a
.NET Golden Path needs no Application Model change to begin. .NET 10 and NuGet Central Package
Management are fixed inputs, and the semantic type mapping is already specified. The work that remains
before implementation is the ADR: it should settle the open decisions above, adopt the defect list as
explicit non-goals, and, following the NestJS precedent, start with a narrow slice — solution skeleton,
`Directory.Packages.props`, `Directory.Build.props`, `global.json`, and the framework-free Core domain
models — before any persistence or HTTP milestone.
