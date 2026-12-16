# ADR-101 — .NET as the Third Golden Path

## Status

Accepted — Milestones 8.0 through 8.5. Schedules Release 3, Phase 8 of the
[Roadmap](../../ROADMAP.md). Milestone 8.1's layout, reserved-name and SDK-pin decisions are recorded in
[ADR-102](ADR-102-dotnet-solution-skeleton.md); milestone 8.2's use-case layer, typed commands and test framework
in [ADR-103](ADR-103-dotnet-core-use-cases-and-unit-tests.md); milestone 8.3's in-memory persistence in
[ADR-104](ADR-104-dotnet-in-memory-infra-persistence.md); milestone 8.4's REST entrypoint, error contract and
OpenAPI decision in [ADR-105](ADR-105-dotnet-web-api-entrypoint-and-error-contract.md); milestone 8.5's
bootstrap wiring and generated-project gate in
[ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md), which satisfies this ADR's gate
condition (the generated application builds, passes its tests and boots) while Release 3 stays open.

## Context

The generator implements two technologies: Java, through `java-spring-clean` and
`java-spring-clean-multimodule` (ADR-011, ADR-014), and NestJS, through `nestjs-clean-architecture`
(ADR-057). ADR-057 executed ADR-011's consequence that a second technology must verify that no
Java-specific assumption leaked into the Core or IR. A third technology repeats that test against an
IR that has now been shaped by two paths, and it is the first statically typed, nominal type system
after Java, so it checks the semantic type mapping in a way TypeScript could not.

Four hand-written ASP.NET Core services by the same author share one solution layout. They are held
outside this repository; only their analysis is, in
[.NET Reference Architecture](../target-architecture/DOTNET-REFERENCE-ARCHITECTURE.md). That document
classifies their conventions, lists twelve defects the generator must not reproduce, pairs each with
the platform practice that replaces it, and ends with nineteen open decisions. This ADR answers the
decisions that shape the solution and the first slice, and assigns every other one to the milestone
that first needs it; the traceability table at the end maps all nineteen.

The [Solution Specification](../SOLUTION-SPECIFICATION.md)'s phase plan sketched a .NET Golden Path
(`company-dotnet-service`, with a `persistence-ef` module) before any reference was analyzed. This ADR
supersedes that sketch; in particular, it does not pre-decide EF Core (D8).

Two inputs were fixed by the owner before the analysis: **.NET 10** and **NuGet Central Package
Management**.

## Decision

.NET will be the third technology implemented by the generator, as an independent Golden Path with one
profile:

```text
dotnet-clean-architecture
```

* technology: language `csharp`, `languageVersion` `"14"` (the C# release that ships with .NET 10),
  framework `aspnetcore`. As the Java adapter renders its `languageVersion` into the build, this one is
  rendered as `<LangVersion>` in `Directory.Build.props`, so the profile value is the one the compiler
  uses rather than a label. The target framework moniker, `net10.0`, is a technology-adapter value.
* architecture: style `clean-architecture`, the style of the three existing profiles.
* templatePack: `dotnet-clean-architecture`.
* adapter package: `packages/adapter-dotnet`, registered through the producer registry milestone 7.1
  introduced. The Core gains no dependency on it.

There is one profile, not a single-project and a multi-project pair. A .NET solution is multi-project
by nature, so the Java split (ADR-014) has no counterpart, and this follows the precedent of ADR-099,
where the owner kept the NestJS Golden Path to a single profile.

The classification discipline of ADR-057 applies unchanged: no convention observed in the references
is copied into templates until it is classified as Application Model, Profile, Module, Technology
Adapter, Rule, Transformer or Template. Library versions and SDK versions observed in the references
are historical facts, not generator requirements.

### D1 — Platform: .NET 10 LTS

.NET 10 is a long-term-support release (November 2025). .NET 11 shipped on 10 November 2026 as a
standard-term release; under the current policy both are supported until November 2028, so choosing
.NET 11 would not lengthen the support window, and .NET 10 is the version all four references already
target. The next long-term-support release, .NET 12, is expected in November 2027. Moving the profile
to it is a change to adapter values (target framework, SDK pin, package versions) and to the
`languageVersion`, recorded in [Current State](../project/CURRENT-STATE.md), not a redesign. Sources:
[.NET releases, patches, and support](https://learn.microsoft.com/dotnet/core/releases-and-support),
checked December 2026.

### D2 — Modules, projects and names (open decision 8)

The module ids are the NestJS path's, so module selection, boundary gates and documentation read the
same across the two newer Golden Paths. Each module owns one production project and its test project.

| Module | Requires | Production project | Test project |
| --- | --- | --- | --- |
| `build` | — | solution-level files (D5, D6) | — |
| `core` | — | `src/main/Core` | `src/test/UnitTest.Core` |
| `infra-persistence` | `core` | `src/main/Infra.Persistence` | `src/test/IntegrationTest.Infra.Persistence` |
| `web-api` | `core` | `src/main/EntryPoint.WebApi` | `src/test/IntegrationTest.EntryPoint.WebApi` |
| `bootstrap` | `core`, `infra-persistence`, `web-api` | `src/main/Bootstrap` | `src/test/IntegrationTest.Bootstrap` |

* **The composition root is a separate `bootstrap` project.** It is the only
  `Microsoft.NET.Sdk.Web` project and owns `Program.cs` and `appsettings*.json`. `EntryPoint.WebApi`
  is a class library with a `FrameworkReference` to `Microsoft.AspNetCore.App`, so the web module no
  longer has to reference the persistence project. This is the module-selection problem ADR-081 fixed
  for NestJS and ADR-015 avoided for Java; the references' own layout, where the web project is the
  composition root, is not kept. If milestone 8.4 chooses MVC controllers, their assembly is added to
  the host explicitly (`AddApplicationPart`) rather than left to build-time discovery, and 8.5's runs
  gate proves the routes are served.
* **The persistence project is named after the module, not the technology.** The references name it
  `Infra.<Technology>`; here the technology is a profile option (D8), and an option changes the
  project's content, not its name.
* **The module graph is the NestJS graph, so `build` is not required by the other modules.** A `core`
  selection alone therefore produces `Core.csproj` without `Directory.Build.props` or a solution, and it
  does not build. The guarantee is narrower and is tested: **every module selection that includes
  `build` and at least one project-owning module produces a solution that builds**, asserted in 8.1 by a per-selection native smoke, the .NET
  counterpart of ADR-086's per-selection gate. The solution lists only the selected modules' projects,
  derived by a Transformer from the module set. 8.1's `profile.yaml` declares only `build` and `core`,
  because the producer registry rejects a declared module without a producer; each later milestone adds
  its module.
* **Files.** Folders and project files keep the references' short names (`src/main/Core/Core.csproj`).
  The solution file is `<application.name>.slnx`. The folder and namespace layout inside each project
  (the references' `Commons/` and `Domains/<Feature>/<Concern>/`) is decided by 8.1's design before its
  goldens are recorded, because moving generated paths later is the breaking change ADR-081 had to
  accept.
* **Root namespace.** `RootNamespace` and `AssemblyName` are `<root>.<Project>`, so two services with
  different root namespaces never produce colliding assemblies. `<root>` is the Application Model's
  `application.namespace`, with the first character of each dot-separated segment upper-cased by an
  ASCII rule independent of the machine's culture, and nothing else changed: `Company.Payments` stays
  `Company.Payments`, and the existing examples' `io.github.jtsato.walletservice` becomes
  `Io.Github.Jtsato.Walletservice`. The adapter raises a coded generation error, never uncompilable
  output, when the namespace is absent (as the Java adapter already requires one), when a segment is
  empty or is not a valid C# identifier, or when an upper-cased segment equals an entity's C# type name,
  compared case-sensitively, which would make the entity's simple name resolve to a namespace
  (`io.github.wallet` with an entity `Wallet` fails). The derivation is a Technology Adapter rule; the model
  is not changed to suit C#.

### D3 — Core has no package references (open decisions 6 and 19, in part)

Core references the base class library only: no ASP.NET Core, no data access, no
`Microsoft.Extensions.DependencyInjection.Abstractions`, and no FluentValidation. This is the
framework-free Core ADR-057 required for NestJS, and it departs from the references, whose Core depends
on FluentValidation and Newtonsoft.Json.Schema.

* Validation is generated code, as NestJS milestone 7.9 generated framework-free validation, so Core
  needs no validation library.
* Core's dependency-injection registrations do not live in Core. Where the registrations of each layer
  live — all in `bootstrap`, as ADR-081 placed NestJS wiring, or in per-layer extension methods in the
  outer projects — is decided by 8.5.
* Base-library types such as `TimeProvider` are not package references and are allowed. Whether Core
  injects `TimeProvider` or a clock port that wraps it (open decision 19) is decided by the auditing
  milestone.

### D4 — Semantic type mapping and identifiers (open decision 3)

The C# column of [Solution Specification §12](../SOLUTION-SPECIFICATION.md) becomes binding for this
adapter: `string` → `string`, `boolean` → `bool`, `int32` → `int`, `int64` → `long`, `decimal` →
`decimal`, `uuid` → `Guid`, `date` → `DateOnly`, `datetime` → `DateTimeOffset`. The specification's
initial set also names `text`, `int16`, `float`, `double`, `time` and `binary`; model schema 1.0 accepts
none of them, and each is mapped when the schema gains it.

The mapping lives in the Technology Adapter. A Transformer emits, for every property, its name, its full
C# type including any `?`, and whether it carries the `required` modifier, so templates contain no type
resolution and no optionality conditionals. Property names are the model's attribute names with the
first character upper-cased by the same ASCII rule as D2 (`id` → `Id`, `createdAt` → `CreatedAt`).

The identifier is the model's `identifier: true` attribute with its mapped type, so the wallet example
generates a `Guid Id`. It is always non-nullable and `required`, whatever the attribute's own `required`
flag says. An entity without an identifier is an error, as on the NestJS path, raised here with a
code; so is an entity with more than one `identifier: true` attribute, which the NestJS transformer
resolves silently by taking the first. The references' base `Entity` with a hard-coded `long Id` is not generated.

### D5 — Domain models and nullability (open decisions 11 and 12)

* **Domain models are `sealed record` types with `init` properties.** Records give value equality and
  `ToString` without the hand-written boilerplate the references carry, and `with` expressions give
  partial updates without setters. Properties are not positional, so adding an attribute never
  reorders a constructor.
* **Nullable reference types are enabled**, with `WarningsAsErrors` set to `nullable`, in the generated
  `Directory.Build.props`. Generated code is produced to compile without nullable warnings, which the
  native smoke verifies, and the setting then protects the user's own later code. Full
  `TreatWarningsAsErrors` is not enabled.
* **Optionality follows the model.** A `required: true` attribute is a non-nullable property with the
  C# `required` modifier; an optional attribute is `T?` for value and reference types alike.
* **`ImplicitUsings` is enabled**, as in every Microsoft project template since .NET 6. It imports
  `System`, `System.IO`, `System.Threading` and `System.Threading.Tasks` among others, so entity names
  such as `Task`, `File`, `Path`, `Directory`, `Thread`, `Timer` or `Type` would be ambiguous in
  consuming code, and an attribute named like its entity cannot be a member of it. The adapter owns a
  reserved-name policy for these cases — a coded generation error or full qualification — decided in
  8.1 and covered by its tests. The same policy rejects, with a coded error, entity and attribute names
  that are not valid C# identifiers once upper-cased (a hyphen, a leading digit), which model schema 1.0
  does not exclude.

### D6 — Solution, SDK pin and package management (open decisions 13, 14 and 15)

* **`.slnx`.** The .NET 10 SDK's `dotnet new sln` produces it, and it has no project GUIDs, so the
  generator never needs to derive one. No `UserSecretsId` is generated either.
* **`global.json`** pins an SDK version declared by the adapter, with `rollForward: latestPatch` and
  `allowPrerelease: false`. `latestPatch` accepts a newer patch in the pinned feature band, which a CI
  runner may have preinstalled; only `disable` would guarantee the exact SDK, at the price of failing on
  every machine without that exact patch. The cost of `latestPatch` is that a machine with only another
  feature band of .NET 10 cannot build until it installs the pinned one. Installing the pinned version
  in generated CI through `actions/setup-dotnet`'s `global-json-file` input is the intent for the CI
  milestone, which must first verify how that action treats `rollForward`. For the repository's own
  native smoke, 8.1 ties the SDK version its CI installs to the adapter's pin, by a single source or an
  assertion, so the generated `global.json` and the CI runner cannot drift apart.
* **Central Package Management**, with `ManagePackageVersionsCentrally` and
  `CentralPackageTransitivePinningEnabled` set to `true` and no `Version` on any `PackageReference`.
  Each package has a single concrete version in `Directory.Packages.props`, never a floating version or
  a bracketed range. The version catalog is a Technology Adapter value.
* **No NuGet lock files.** Unlike npm's ranges, centrally declared concrete versions with transitive
  pinning, resolved by NuGet's lowest-applicable-version rule, already restore the same graph from a
  fixed feed, so a lock file would add a golden to regenerate whenever any version moves for little
  gain. This matches ADR-091, which declined a generated npm lockfile as a separate decision; the CI
  milestone will meet the same consequence, since `setup-dotnet`'s dependency cache keys on
  `packages.lock.json`. NuGet Audit keeps its .NET 10 default, which reports transitive advisories as
  warnings; whether generated CI fails on them is decided by the CI milestone.

### D7 — Defects adopted as non-goals

The twelve defects in the reference document are explicit non-goals: no milestone may generate a
process-wide culture, SQL identifiers built from input, quote-doubled bound parameters, a blocking or
serializable-by-default unit of work, the references' status mapping or rejected-value echo in field
errors, identity read from an unvalidated token, a hard-coded path base, host-time-zone timestamps,
drifting container ports or image versions, finalizers, `--force --no-cache` restores, or an unpinned
SDK. Each milestone that touches one of those areas cites the defect and the practice paired with it.

D7 therefore already settles part of two deferred decisions: error fields never echo the rejected value
(part of open decision 9), and the unit of work is fully asynchronous and not `Serializable` by default
(part of open decision 4). Milestone 8.4 and the relational-persistence ADR decide the rest.

### D8 — Persistence starts in memory

Persistence starts as an in-memory repository behind the Core gateways. This is a deliberate departure
from the references, all four of which are backed by a database: it keeps `dotnet test` and the
generated-project smoke free of any database or container runtime. The generator precedent is NestJS
milestone 7.4; unlike ADR-057, this is not reference parity. A relational adapter arrives later as a
value of a `persistence` profile option (ADR-017, NestJS milestone 7.26). **This ADR makes no database,
data-access or migration decision**: Dapper or EF Core (open decision 1), schema management (2), the
remainder of the unit-of-work model (4) and the persistence test harness (17) are decided together by
the ADR of that milestone, with the reference document's practice rows 2, 3 and 4 as input.

## Initial scope

Milestone 8.1 generates the profile skeleton and nothing that runs:

* the `build` module: `global.json`, `Directory.Build.props`, `Directory.Packages.props`, the `.slnx` and
  `.gitignore`;
* the `core` module: `Core.csproj` and one `sealed record` per entity, with no framework or package
  reference.

Its input is the existing `examples/wallet-service` model, unchanged. A model change needed to
generate C# would be the leak this Golden Path exists to find, and is reported rather than made. The
same file is the Java golden input, so sharing it is deliberate: a change made to it for one path is
visible in the other's goldens. NestJS has its own example; .NET does not, until a capability needs
model content the Java example lacks.

The first milestone excludes use cases, REST entrypoints, persistence, dependency-injection wiring, test
projects and a runnable application. Its validation includes the per-selection native smoke of D2,
running `dotnet build` on each generated selection that includes `build`, opt-in locally and required in
CI through a `CODEGEN_REQUIRE_DOTNET_SMOKE` flag, as `CODEGEN_REQUIRE_MAVEN_SMOKE` does for Maven.

## Milestones

Recorded in the Roadmap. Numbers after 8.1 are a sequence, not a commitment.

| ID | Title | Decides |
| --- | --- | --- |
| 8.0 | .NET Reference Architecture Analysis (Done: the reference document) | — |
| 8.1 | .NET Profile, Template Pack and Solution Skeleton | D1–D6 as above; in-project layout; reserved names |
| 8.2 | Core Use-Case Layer and Unit Tests | commands typed or raw strings (5); test framework |
| 8.3 | In-Memory Infra-Persistence | — |
| 8.4 | Web-API REST Entrypoint and Error Contract | entrypoint shape (7); remainder of error contract (9); OpenAPI (16) |
| 8.5 | Bootstrap Wiring and Generated-Project-Runs Gate | registration placement (D3) |

Later milestones follow the NestJS parity order: pagination and filtering, health checks, localization
(open decision 10), CRUD, sorting, uniqueness, repository hygiene, environment configuration and CORS,
container packaging, generated CI, relational persistence (D8), soft delete, auditing (19), and a module
boundary gate, which also answers whether an architecture-test suite is generated (18).

## Open decision traceability

| Open decision | Settled by |
| --- | --- |
| 1 Data access, 2 schema management, 17 persistence tests | Relational-persistence ADR (D8) |
| 3 Identifier type | D4 |
| 4 Unit of work | Asynchrony and isolation default by D7; remainder by the relational-persistence ADR |
| 5 Commands | 8.2 |
| 6 Core dependencies | D3 |
| 7 Entrypoint shape | 8.4 |
| 8 Module names and composition root | D2 |
| 9 Error handling | No value echo by D7; remainder by 8.4 |
| 10 Localization resources | Localization milestone |
| 11 Classes or records | D5 |
| 12 Nullable reference types | D5 |
| 13 `.sln` or `.slnx` | D6 |
| 14 `rollForward` | D6 |
| 15 Restore reproducibility | D6; NuGet Audit CI policy by the CI milestone |
| 16 OpenAPI | 8.4 |
| 18 Architecture tests | Module boundary gate milestone |
| 19 Clock | Auditing milestone (D3 allows `TimeProvider` in Core) |

## Explicitly deferred

Out of scope until scheduled as their own milestones: authentication and authorization (the
references' unvalidated-token pattern is defect 6, not a precedent), relational persistence and
migrations, pagination, filtering and sorting, soft delete, uniqueness, auditing, localization,
OpenAPI completeness, CORS and environment configuration, container packaging, generated CI, mutation
testing, correlation-id propagation, request logging, response compression and JSON-schema validation.

## Consequences

* The Core and IR are tested by a third technology. Any IR change this path needs is a finding and
  gets its own ADR.
* `packages/adapter-dotnet` is a new workspace package: it needs its root `tsconfig.json` reference,
  its `package-lock.json` workspace entry, and an `adapter-dotnet` row in the ADR-096 architecture lint
  rules alongside `adapter-java` and `adapter-nestjs`. Its goldens live under
  `tests/golden/dotnet-clean-architecture/...` and its smokes under `tests/smoke/dotnet-*`, separate
  from the other paths (ADR-014, ADR-057). Per ADR-010, golden coverage accompanies each milestone that
  changes generated artifacts.
* The repository's CI gains a .NET SDK, installed through a SHA-pinned `actions/setup-dotnet`, for the
  native smoke, and [Quality Gates](../project/QUALITY-GATES.md) gains a .NET policy section next to the
  Maven one. Contributors without the SDK skip that smoke locally, as they skip the Maven smokes without
  Maven.
* Pinned SDK and package versions are recorded in Current State when 8.1 lands.
* As with NestJS milestone 7.7, the path is not release-ready until a gate builds, tests and boots the
  generated application.
