# ADR-105 — .NET Web-API REST Entrypoint and Error Contract

## Status

Accepted — Milestone 8.4. Implements the entrypoint step [ADR-101](ADR-101-dotnet-as-third-golden-path.md)
assigned to milestone 8.4 and settles its open decisions 7 (entrypoint shape), 9 (the remainder of error
handling) and 16 (OpenAPI).

Amended by [ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) (Milestone 8.5): D7's
hosting contract is now generated once as `WebApiRegistrations` (the repetition it called the cost is gone),
the rejection of generated registration extensions in the web project no longer holds, and D11's rejection of
`Microsoft.AspNetCore.Mvc.Testing` is reversed for `IntegrationTest.Bootstrap` only.

## Context

Milestone 8.3 generates the Core use cases and an in-memory implementation of their gateways, but nothing calls
the use cases. Milestone 8.4 adds the REST entrypoint: an `EntryPoint.WebApi` class library with the endpoints,
the request and response records, the presenters and the error contract, plus an `IntegrationTest.EntryPoint.WebApi`
project that exercises them over an in-memory test server. The host that registers everything and runs it
(`Bootstrap`, `Program`, dependency-injection extensions) belongs to milestone 8.5, so the library must be usable
from a host this milestone does not generate, and every name and route chosen here has to stay stable when 8.5
arrives.

The decisions below were measured on SDK 10.0.115 (full profile: restore and build with zero warnings, 23 of 23
generated tests; `[build, core, web-api]`: 17 of 17; a primitives model: 65 of 65) before being fixed.

## Decision

### D1 — Minimal APIs, one static class per entity

Per entity a `public static class <T>Endpoints` declares `public static RouteGroupBuilder
Map<T>Endpoints(this IEndpointRouteBuilder endpoints)` and two private static handlers, `CreateAsync` and
`GetByIdAsync`, that return `TypedResults` (`Created<TResponse>` and `Ok<TResponse>`). Controllers are not
generated: a class library of minimal-API endpoints needs no `AddApplicationPart` (the concern ADR-101 recorded
for controllers), and the mapping method is the single registration point 8.5 calls.

### D2 — Routes

The group is `/<kebab(T)>s` with `.WithTags("<kebab(T)>s")` (`LedgerEntry` becomes `/ledger-entrys`, the same naive
plural as the feature folder). `POST` maps `string.Empty` and answers `201` with a relative `Location`
`/<route>/<id>` and the entity as the body; `GET /{id}` answers `200`, `404` for an unknown identifier and `400`
for a malformed one. Operation names are `Create<T>` and `Get<T>ById`; both operations declare
`.Produces<ResponseStatus>(400)` and the `GET` also `404`.

### D3 — The identifier binds as text

The route parameter is a `string`. `<T>Presenter.ToQuery(string id)` parses it with `InvariantText.TryParse` into
the identifier's type; a failure throws `ValidationException` with one `FieldViolation` whose field is the
identifier's model attribute name, the key `common.error.invalid-value` and the text `Invalid value.`. A string
identifier is not parsed. No route constraint is used, so a malformed identifier is a `400` produced by the
shared handler and never a `404`. The value is never echoed.

### D4 — Request, response and presenter

`Create<T>Request` is a `sealed record` whose properties are all `T?` with `{ get; init; }`, so a missing member is
`null` and Core's validators decide what is required; `<T>Response` carries the domain record's modifiers and
types. Both declare `[JsonPropertyName("<model attribute name>")]` on every property, in a compact layout. A
`datetime` request property also declares `[JsonConverter(typeof(DateTimeOffsetJsonConverter))]` and its file
imports the shared presenters namespace. `<T>Presenter` is `internal static` with `ToCommand`, `ToQuery`,
`ToResponse` and `ToLocation`; nothing in it is resolved by a template (the transformer supplies every
expression, parser type and message).

### D5 — No JSON envelope

Successful bodies are the entity itself, not a wrapper. The error body is the contract of D6.

### D6 — Error contract and exception handler

`ResponseStatus { code, message, fields[{ name, message }] }` is the error body (parity with the Java and NestJS
Golden Paths; ProblemDetails was rejected). `WebApiExceptionHandler : IExceptionHandler` maps:

| Exception | Response |
| --- | --- |
| `ValidationException` | `400`, the exception's message (`Invalid request.`), one field per violation (`Field`, `DefaultMessage`) |
| `NotFoundException` | `404`, `<T> was not found.`, no fields |
| `BadHttpRequestException` whose inner exception is a `JsonException` | `400`, `Invalid request.`, one field named by the JSON path without its `$.` prefix and the text `Invalid value.`; no field when the path is absent, is not `$.`-prefixed or is not an ASCII identifier |
| any other `BadHttpRequestException` | its own status code, `Invalid request.`, no fields |
| anything else | the exception is logged (`Unhandled exception.`) and the response is `500`, `Internal server error.`, no fields |

The exception's message is written only for the Core exceptions, whose messages are fixed texts; for every other
exception it is never written. The handler writes with `Response.WriteAsJsonAsync`.

### D7 — The hosting contract (no registration code generated)

Milestone 8.4 generates no registration code. A host must, and `WebApiTestHost` does:

* `AddExceptionHandler<WebApiExceptionHandler>()`;
* `Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true)`, so a binding failure reaches the
  handler instead of being answered by the framework;
* `ConfigureHttpJsonOptions` with `PropertyNameCaseInsensitive = false` and `NumberHandling =
  JsonNumberHandling.Strict`;
* `UseExceptionHandler(new ExceptionHandlerOptions { ExceptionHandler = static _ => Task.CompletedTask })` (the
  parameterless `UseExceptionHandler()` throws at startup in a host with no error path; measured);
* the use-case registrations (`ICreate<T>UseCase`, `IGet<T>ByIdUseCase`) and `Map<T>Endpoints()`.

Milestone 8.5 must reuse this contract verbatim; the repetition between `WebApiTestHost` and the bootstrap is the
cost of generating no registration code now. This refines ADR-101 D3: 8.4 ships a documented hosting contract, not
registration code.

### D8 — JSON behavior

Names are explicit and case-sensitive; unknown members are ignored; numbers are strict (a string where a number is
expected is rejected); nulls are written; a `decimal` keeps its scale; a `DateOnly` is `yyyy-MM-dd`. A
`DateTimeOffset` requires an explicit offset or `Z`: the framework's default reader parsed an offset-less value as
host-local time (a measured defect), so the generated `DateTimeOffsetJsonConverter` rejects it with a
`JsonException` whose `Path` names the member. A value of the wrong type is reported under its member and never
echoed.

### D9 — OpenAPI

The built-in `Microsoft.AspNetCore.OpenApi` was chosen over Swashbuckle (rejected). Milestone 8.4 emits only the
metadata it needs (`WithName`, `WithTags`, `Produces<ResponseStatus>`); the package, `AddOpenApi` and `MapOpenApi`
belong to the host (8.5 and later). Probes recorded the decimal-as-`number`/`double` rendering, a host concern.

### D10 — Projects

`EntryPoint.WebApi.csproj` uses `Microsoft.NET.Sdk` with `<FrameworkReference Include="Microsoft.AspNetCore.App" />`
and one `ProjectReference` to Core; no `PackageReference`. `RootNamespace` and `AssemblyName` are
`<Root>.EntryPoint.WebApi`. A class library with a `FrameworkReference` keeps only the seven base implicit usings
(measured), so the generated files import what they use, and the Web SDK's implicit usings stay a host (8.5)
matter, as ADR-102 anticipated. `IntegrationTest.EntryPoint.WebApi` is an `Exe` (xunit.v3 on the Microsoft Testing
Platform) referencing `Microsoft.AspNetCore.TestHost`, `xunit.v3` and `EntryPoint.WebApi`.

### D11 — Package catalog

`Microsoft.AspNetCore.TestHost` `10.0.16` is added to the Central Package Management catalog, before `xunit.v3`
`4.0.4`. `Microsoft.AspNetCore.Mvc.Testing` was rejected because it needs an application entry point, which this
milestone does not generate. The TestHost patch is newer than the local runtime (`10.0.15`) and works; it moves
with runtime patches.

### D12 — Tests

Eleven tests for the wallet example: the exception handler returns `500` without details (1); the converter reads
an offset, reads `Z` and rejects a missing offset (3); create returns `201` with its `Location`, lists missing
values with their fields, reports a value of the wrong type without echoing it and reports malformed JSON with no
field (4); get-by-id returns the entity and returns `404` (2), plus one for a malformed identifier when the
identifier is not a string (1). Each endpoint-test class has a private nested fake gateway and a `StartAsync(gateway)`
that uses `WebApiTestHost`.

### D13 — Not rendered

`unique`, `uniqueGroups` and `audited` are accepted and not rendered, as in 8.2 and 8.3.

### D14 — A duplicate identifier stays a 500

The in-memory repository's `InvalidOperationException` is not mapped to a `409`: uniqueness is a later milestone,
and mapping a framework exception by its type would hide unrelated failures.

## Reserved names and validation

* The six shared types are reserved like the Core exceptions (`ResponseStatus`, `ResponseStatusField`,
  `WebApiExceptionHandler`, `InvariantText`, `DateTimeOffsetJsonConverter`, `WebApiTestHost`); `DOTNET015` fires
  for an entity named like one, and `DOTNET017` for a root or feature segment equal to one.
* `DOTNET017` also covers 27 framework types the generated code refers to by simple name (`StatusCodes`,
  `HttpContext`, `ILogger`, `JsonSerializer` and so on), reported as `<namespace>.<name>`; each namespace is taken
  from `WebApiTypeNames.ts`, never typed by hand, and a unit test asserts every entry resolves there. The
  attribute `JsonPropertyName` is declared by the framework as `JsonPropertyNameAttribute`; it is resolved through
  that class. A true positive: entity `StatusCode` makes the feature `StatusCodes`, which breaks the endpoints with
  `CS0234`.
* `DOTNET018` covers `Create<T>Request` and `<T>Response` (they declare every attribute); `DOTNET019` covers all
  nineteen generated names.
* New `DOTNET020` (path `entities[i].name`, after `DOTNET019` and before `DOTNET008`): a generated type that a
  namespace the generated web API files import also declares. Two groups: the endpoints (importing
  `Microsoft.AspNetCore.Builder`, `.Http`, `.Http.HttpResults` and `.Routing`, and referring to `ICreate<T>UseCase`,
  `IGet<T>ByIdUseCase`, `Create<T>Request`, `<T>Response` and `<T>Presenter`) and the endpoint tests (importing
  `Microsoft.Extensions.DependencyInjection`, referring to `<T>`, the gateways and the use cases). One issue per
  group and name; the message names the first namespace in group order that declares it. A true positive: entity
  `Http` generates `HttpResponse`, ambiguous with `Microsoft.AspNetCore.Http.HttpResponse` (`CS0104`).
* `WebApiTypeNames.ts` lists the public top-level non-generic types of twelve namespaces (594 declarations) and is
  derived by `scripts/dotnet/list-web-api-type-names.cs` from the reference packs and the restored TestHost
  package; the .NET solution build smoke re-runs the script and fails if the list is stale. It is never edited by
  hand.

## Alternatives rejected

* **Controllers** with `AddApplicationPart`: more registration surface and no benefit over route groups.
* **ProblemDetails**: breaks the response-body parity with the other Golden Paths.
* **Route constraints** (`{id:guid}`): an unmatched route is a `404` with an empty body, hiding the malformed value
  from the error contract.
* **Mapping `InvalidOperationException` to `409`** (D14).
* **Generated DI extensions** now: they belong to the bootstrap (8.5).
* **Swashbuckle** and **`Microsoft.AspNetCore.Mvc.Testing`** (D9, D11).

## Consequences

* The wallet example generates 50 files (`build` 6, `core` 19, `infra-persistence` 9, `web-api` 16; `--module
  web-api` alone yields 35 because it selects `core` too); goldens are 50 files, 16 new and 2 changed
  (`Directory.Packages.props`, `wallet-service.slnx`).
* Known behaviors, documented rather than fixed: a `415`, a `405` and an unknown route answer with an empty body
  (the framework short-circuits before the handler); a JSON syntax error after an unknown member may name that
  member as the field (the value is never echoed); the `Location` is relative and ignores a future path base; a
  duplicate identifier is a `500` until uniqueness exists.
* The framework type list and the TestHost version must be kept in step: a TestHost bump needs the script re-run
  (the build smoke catches drift).
* `DOTNET020` and the extended `DOTNET017` apply whatever modules are selected.
* CI gains a nuget.org fetch of `Microsoft.AspNetCore.TestHost`.
* Hand-offs to milestone 8.5: reuse the hosting contract verbatim, register the use cases and the in-memory
  repository as singletons, add `AddOpenApi` and `MapOpenApi`, and decide the Web SDK implicit usings.
* Measured values, counts and smoke results are recorded in
  [Current State](../project/CURRENT-STATE.md#milestone-84-validation).
