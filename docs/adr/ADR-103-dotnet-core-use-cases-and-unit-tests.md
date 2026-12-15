# ADR-103 — .NET Core Use-Case Layer and Unit Tests

## Status

Accepted — Milestone 8.2. Records the decisions [ADR-101](ADR-101-dotnet-as-third-golden-path.md) assigned
to milestone 8.2 (typed or raw-string commands, the test framework) and the places where measuring the
milestone refined ADR-101 and [ADR-102](ADR-102-dotnet-solution-skeleton.md).

## Context

Milestone 8.1 generates a solution skeleton and one framework-free record per entity. Milestone 8.2 adds
the first behaviour: the use cases of the Core, the ports they call, the validation and exception
contract they share, and the first test project that runs them. The NestJS Golden Path already ships the
same slice (milestones 7.3 and 7.9: create and get-by-id per entity), so 8.2 reaches that parity and no
further. Out of scope: update, patch, delete, paging, filter, sort, uniqueness (`unique`, `uniqueGroups`
and `audited` stay accepted and not rendered), a clock, dependency-injection registrations, a coverage
collector, localization, generated CI or README, and the `Infra`, web and bootstrap projects.

Every load-bearing choice below was probed with SDK `10.0.115`: the planned wallet files restore, build
with 0 warnings and 0 errors, and `dotnet test` runs 6 of 6.

## Decision

### D1 — Operations, files and names

Per entity, `Core` gains ten files beside the model (eleven in all), under
`src/main/Core/Domains/<Feature>/`:

| Folder | Files |
| --- | --- |
| `Models/` | `<T>` (unchanged) |
| `Commands/` | `Create<T>Command`, `Create<T>CommandValidator` |
| `Queries/` | `Get<T>ByIdQuery`, `Get<T>ByIdQueryValidator` |
| `Gateways/` | `ICreate<T>Gateway`, `IGet<T>ByIdGateway` |
| `UseCases/` | `ICreate<T>UseCase`, `Create<T>UseCase`, `IGet<T>ByIdUseCase`, `Get<T>ByIdUseCase` |

Namespaces are `<Root>.Core.Domains.<Feature>.<Concern>`. The shared contract lives in
`src/main/Core/Commons/Exceptions/` (`CoreException`, `FieldViolation`, `ValidationException`,
`NotFoundException`), namespace `<Root>.Core.Commons.Exceptions`. No dependency-injection tokens are
generated; registration is the bootstrap's business (milestone 8.5).

### D2 — Typed commands (ADR-101 open decision 5)

Every command and query property is `T?` with the ADR-101 D4 mapped type (`Guid?`, `decimal?`, `string?`).
Core does no parsing and takes no raw strings. A JSON value of the wrong type is rejected before the
use case runs; milestone 8.4 must map such type mismatches to field violations **without echoing the
offending value**.

### D3 — Validation

One `internal static` validator per command and query, called first by the use case. It collects the
violations in model order and throws one `ValidationException`. Validation is presence only: `is null` for
value types, `string.IsNullOrWhiteSpace` for strings. The identifier is always required; optional
attributes are not validated. A `FieldViolation(Field, MessageKey, DefaultMessage)` names the model
attribute (camelCase) and never a value. Keys and texts come from `CoreMessageRules.ts`:

| Case | Key | Default text |
| --- | --- | --- |
| Summary (`ValidationException`) | `common.error.invalid-request` | `Invalid request.` |
| Identifier missing | `common.identifier.required` | `Identifier is required.` |
| Other required attribute | `<typename lower-case>.<attribute>.required` | `<Property> is required.` |
| Not found (`NotFoundException`) | `<typename lower-case>.not-found` | `<Type> was not found.` (no identifier) |

### D4 — Asynchrony

Use cases and gateways expose `Task<T> ExecuteAsync(..., CancellationToken cancellationToken)`; the token is
required, with no default. Use cases are `async`, so a validation failure surfaces through the returned
task, not as a synchronous throw.

### D5 — Test framework

`xunit.v3` `4.0.4` only, on the Microsoft Testing Platform v2 runner, selected by the `test` section of the
generated `global.json`:

```json
"test": { "runner": "Microsoft.Testing.Platform" }
```

Without it the .NET 10 `dotnet test` fails for an xunit.v3 project. There is no `Microsoft.NET.Test.Sdk`,
no coverage collector, no assertion library and no mocking library; the tests use private nested fakes.
The Central Package Management catalog is exactly `[{ id: "xunit.v3", version: "4.0.4" }]`; the project
references the package without a version. The measured transitive graph (no advisories): `xunit.v3.mtp-v2`,
`xunit.v3.core.mtp-v2`, `xunit.v3.assert`, `xunit.v3.common`, `xunit.v3.extensibility.core`,
`xunit.v3.runner.common` and `xunit.v3.runner.inproc.console` `4.0.4`; `xunit.analyzers` `2.4.0`;
`Microsoft.Testing.Platform`, `.MSBuild`, `Extensions.Telemetry` and `Extensions.TrxReport.Abstractions`
`2.5.3`; `Microsoft.ApplicationInsights` `2.23.0`; `Microsoft.Bcl.AsyncInterfaces` `6.0.0`;
`Microsoft.Win32.Registry` `5.0.0`; `System.Security.AccessControl` `6.0.1`.
`Core.csproj` stays free of every package, project and framework reference; `UnitTest.Core.csproj`
references `xunit.v3` and `Core` (through a `ProjectReference`) and nothing else.

### D6 — Generated `nuget.config`

The `build` module generates `nuget.config` with `<clear />`, the single `nuget.org` v3 source and a
`packageSourceMapping` with pattern `*`. The reason is declared inputs and supply-chain defence: restore
cannot silently use a source the user's machine configured. (NU1507, the multiple-source warning, was not
reproduced; it is not the reason.)

### D7 — Solution

`core` now owns two projects, `src/main/Core/Core.csproj` and
`src/test/UnitTest.Core/UnitTest.Core.csproj`; the solution folders are, in ordinal order, `/src/`,
`/src/main/` and `/src/test/`.

### D8 — Native smoke

With `CODEGEN_REQUIRE_DOTNET_SMOKE`, per selection: SDK detection (unchanged), then
`dotnet restore <sln> --disable-build-servers`, `dotnet build <sln> --no-restore --disable-build-servers -nologo`
and, for selections that include `core`,
`dotnet test --solution <sln> --no-build --no-ansi --minimum-expected-tests <N>`.

* **Feed unreachable** means restore exited non-zero and every `error <CODE>` it printed is `NU1301`. Unset
  the flag, the smoke skips with a warning; with the flag it fails. Any other restore failure always fails
  (a real run with an `http` source produced `NU1302`, which must not be mistaken for an absent feed).
* **Diagnostics.** Any coded diagnostic matching `\b(warning|error) [A-Za-z]+\d+\b` in restore, build or
  test output fails the smoke except `NU1900` (the vulnerability check could not reach the feed). An
  uncoded diagnostic, such as "Unable to find a project to restore!" for the `[build]`-only solution, is
  tolerated.
* **Test summary** must show `total: N`, `failed: 0` and `succeeded: N`; `N` is 6 for the wallet. The
  `--minimum-expected-tests` argument is a format-independent guard that the run really ran the tests.
* **Environment** adds `TESTINGPLATFORM_TELEMETRY_OPTOUT=1` and `DOTNET_CLI_UI_LANGUAGE=en`; each process has
  a 300 s timeout; the selections test allows eight, the primitives test four.

### D9 — Reserved names

New coded errors (messages and paths are asserted verbatim in `DotNetModelValidator.test.ts`):

| Code | Condition |
| --- | --- |
| `DOTNET015` | an entity type name equals a generated type: `CoreException`, `FieldViolation`, `NotFoundException`, `ValidationException` (in `Core.Commons.Exceptions`), `SelfRegisteredExtensions` (generated by the Microsoft Testing Platform into `<Root>.UnitTest.Core`) |
| `DOTNET016` | an entity type name equals one of the 51 public non-generic types of namespace `Xunit` that every generated test imports |
| `DOTNET017` | a root namespace segment or an entity's feature segment equals one of the four Commons exception types or one of the 51 Xunit types, so that generated code's simple name would resolve to the namespace |
| `DOTNET018` | an attribute's property is named like the generated record that declares it: `Create<T>Command` for any attribute, `Get<T>ByIdQuery` for the identifier |

Ordering: 015 and 016 follow 007 for an entity, 017 follows each 004, and 018 sits between 013 and 014. The
segment `Exceptions` is not reserved. This unavoidably rejects models 8.1 accepted: entity names
`CoreException`, `FieldViolation`, `NotFoundException`, `ValidationException`, `SelfRegisteredExtensions`
and the 51 Xunit names; root or feature segments equal to those; and the two attribute shapes of
DOTNET018. No generated identifier is derived in camelCase from a model name: locals and parameters are
fixed words (`entity`, `command`, `query`, `id`, `gateway`, `expected`, `result`, `exception`,
`cancellationToken`), so a model name cannot collide with them.

### D10 — Templates stay render-ready

Every C# type text, value expression, sample literal, condition, key, message and name comes from the
transformer and `CoreMessageRules.ts`; templates only loop. The `.slnx` empty-folder branch remains the only
template conditional. Test inputs are fixed literals (`"sample"`, `true`, `1`, `1L`, `1.5m`, a fixed `Guid`,
`new DateOnly(2025, 1, 1)`, a fixed `DateTimeOffset`), resolved by `CSharpSampleValueResolver`.

## Refinements to earlier ADRs

* `global.json` now also carries the Microsoft Testing Platform `test` section.
* [ADR-101](ADR-101-dotnet-as-third-golden-path.md) D2's build guarantee now needs a reachable NuGet feed or a
  warm package cache for the native smoke.
* [ADR-102](ADR-102-dotnet-solution-skeleton.md) is partly superseded: the Central Package Management catalog is
  no longer empty, a `nuget.config` is generated, a test project exists, and the smoke no longer treats
  only `CS` diagnostics as failures.
* The reserved lists are extended (DOTNET015-018); see D9.
* The reference architecture's Moq and coverlet are not adopted.
* Vulnerability advisories (`NU1901` to `NU1904`) can turn CI red; that is deliberate.
* The Microsoft Testing Platform telemetry is opted out in the smoke.
* `TestFrameworkTypeNames.ts` goes stale when the `xunit.v3` version changes; the build smoke re-derives it
  with `scripts/dotnet/list-test-framework-type-names.cs` from the restored `project.assets.json` and fails
  on a difference, exactly as for the implicit-using list.
* Milestone 8.4 must map JSON type mismatches to field violations without echoing the value (D2).

## Alternatives rejected

* **Raw-string commands** parsed in Core would put parsing, culture and format rules in the one layer that
  must stay framework-free; typed commands keep them in the entrypoint.
* **A mocking library** (Moq) adds a dependency and a supply-chain history for a fake that is eight lines.
* **`Microsoft.NET.Test.Sdk` with the VSTest runner** is the .NET 10 path being retired; the Microsoft
  Testing Platform runner needs no extra package.
* **NU1507 as the reason for `nuget.config`** was not reproduced, so it would be a false justification.
* **Fully qualifying colliding names** was already rejected by ADR-102; the coded errors continue its policy.

## Consequences

* The wallet example generates 25 files (`build` 6, `core` 19); goldens are 25 files, 18 of them new (`nuget.config` and 17 `core` files; `global.json`, `Directory.Packages.props` and `wallet-service.slnx` changed).
* The unit tests of a generated solution run with `dotnet test --solution <sln>`; no coverage is collected.
* Measured values, counts and smoke results are recorded in [Current State](../project/CURRENT-STATE.md#milestone-82-validation).
