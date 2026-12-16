# ADR-108 — .NET Health Checks

## Status

Accepted — Milestone 8.8. Closes gap X2 and decision XD5 of the
[.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md). Amends
[ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) D3 ("not generated: health checks") and
extends its D6 (the generated-project gate). Release 3 stays open (see D9).

## Context

The NestJS Golden Path serves `GET /health-check/live` and `GET /health-check/ready`
([ADR-078](ADR-078-nestjs-health-checks.md)); the Java Golden Paths expose the Spring Boot actuator health endpoint.
Until milestone 8.7 the .NET host mapped only the OpenAPI document. Milestone 8.8 generates the two probe endpoints
for `dotnet-clean-architecture`, on the paths the 8.15 container probe will target. The module list, `profile.yaml`,
`GenerateCommand.ts`, `Bootstrap`, `Program.cs`, `Bootstrap.csproj` and `appsettings.json` are unchanged.

## Decision

### D1 — Contract

* `GET /health-check/live` and `GET /health-check/ready`, both mapped with `MapHealthChecks(path)`. The paths are the
  constants `HEALTH_LIVE_PATH` and `HEALTH_READY_PATH` of `RestNames.ts`, exported from the adapter and carried to the
  templates by the web API template model (`healthLivePath`, `healthReadyPath`).
* `MapHealthChecks` answers any HTTP method; the contract, the tests and the gate cover `GET` only.
* Status is the framework default: `200` for Healthy and Degraded, `503` for Unhealthy. No health check is
  registered, so both endpoints always answer `200`. The `503` path is neither generated nor tested until a check
  exists (milestone 8.17); no failing check is invented to exercise it.
* Body is the framework default writer. Measured: `200`, `Content-Type: text/plain` (no charset parameter), body
  `Healthy`, `Cache-Control: no-store, no-cache`.

### D2 — Location and shape

* Inside `EntryPoint.WebApi.Commons.WebApiRegistrations`, which already carries the hosting contract shared by
  `Bootstrap` and `WebApiTestHost`. `AddWebApi` gains `services.AddHealthChecks();`. A new
  `MapHealthEndpoints(this IEndpointRouteBuilder)` maps the two paths and `MapWebApi` calls it before the entity maps.
  `Program.cs` already calls `MapWebApi`, so it is unchanged.
* The health checks come from the `Microsoft.AspNetCore.App` shared framework. Measured: the wallet solution builds
  with 0 warnings and 0 errors with no package reference and no project file change.

### D3 — OpenAPI

Both endpoints call `.ExcludeFromDescription()`. Measured on the built host: `/openapi/v1.json` lists exactly
`/wallets` and `/wallets/{id}` both with and without the call, because a health check endpoint carries no operation
metadata. The call is therefore explicit intent and a guard against future metadata, not a fix; the existing
exact-paths assertions (`OpenApiDocumentTests` and the generated-project gate) pass either way and do not by
themselves prove the call. Measured: `ExcludeFromDescription()` on the `IEndpointConventionBuilder` that
`MapHealthChecks` returns needs `using Microsoft.AspNetCore.Http;` (the design assumed `Microsoft.AspNetCore.Builder`
was enough and the build failed with `CS1061`). `WebApiRegistrations` therefore gains that one using.
`Microsoft.AspNetCore.Http` is already imported by `WebApiExceptionHandler` and already covered by the type-name lists,
so it is not a new framework namespace.

### D4 — Readiness semantics

Readiness is process-level, identical to liveness today, as in ADR-078. The routes are separate so a later milestone
can attach the persistence check to readiness only. Readiness is not dependency-aware and must not be described as
such.

### D5 — Type-name lists

`WebApiTypeNames`, `ImplicitUsingTypeNames` and `TestFrameworkTypeNames` are not regenerated, and `ReservedNames`,
`DotNetModelValidator` and the `DOTNET020` groups are unchanged: no namespace new to the framework type-name lists is imported (D3), and the types
used (`AddHealthChecks`, `MapHealthChecks`, `ExcludeFromDescription`) are extension methods. The types of
`Microsoft.Extensions.Diagnostics.HealthChecks` (`HealthCheckOptions`, `HealthStatus`, `HealthReport`, `IHealthCheck`)
are deliberately avoided.

### D6 — Tests and gate

* New shared test `HealthEndpointTests` in `IntegrationTest.EntryPoint.WebApi.Commons` with `ReportsLive` and
  `ReportsReady`: each starts `WebApiTestHost` with `MapHealthEndpoints`, GETs the path and asserts `200`, media type
  `text/plain` and body `Healthy`.
* The generated-project gate goes from 9 to 10 tests: a new test requests both paths on the real Bootstrap host and
  asserts `200`, a `text/plain` content type and `Healthy`, and that the bare `/health-check` answers `404`
  (measured, stable). The OpenAPI exact-paths assertion is unchanged.
* The wallet gains 2 tests (67 to 69, web API 23 to 25); a primitives model passes 180 (178 before). The Bootstrap
  tests are unchanged (4).

### D7 — Files and counts

One template and manifest entry are added (`web-api-health-endpoint-test`, 81 to 82); `web-api-registrations` changes.
Goldens: 1 new (`HealthEndpointTests.cs`), 1 changed (`WebApiRegistrations.cs`), 80 byte-identical. Dry-run: full
profile 82; `build` 6; `core` 32; `infra-persistence` 45; `web-api` 55; `bootstrap` 76; `build` + `infra-persistence`
51; `build` + `web-api` 61; `build` + `bootstrap` 82. `npm run build` precompiles 389 templates in 4 packs.

### D8 — Hand-offs

* 8.14 (environment configuration) decides whether OpenAPI or the probes are restricted by environment.
* 8.15 (containers) probes `/health-check/ready`.
* 8.17 (relational persistence) registers real checks, tags and `HealthCheckOptions` predicates, and decides the body
  format with them.

### D9 — Release readiness

Milestone 8.8 closes gap X2. Release 3 is not complete: localization, update and delete, sorting, uniqueness and
`409`, repository hygiene, environment configuration, containers, generated CI, relational persistence, soft delete,
auditing and the module boundary gate remain planned.

## Divergences from the Java and NestJS contracts

1. The body is the text `Healthy` (`text/plain`), not `{"status":"UP"}`.
2. Readiness is process-level, as in NestJS; Java exposes the actuator health endpoint with no components.
3. The endpoints answer any HTTP method, not only `GET`.

## Alternatives rejected

* **A JSON `UP` writer through `HealthCheckOptions.ResponseWriter`**: it needs `HealthCheckOptions` and
  `HealthReport`, new framework namespaces for the type-name lists, and the options are needed in 8.17 anyway.
* **`HealthCheckOptions` with tags now**: nothing to filter until a check exists.
* **A health class in `Bootstrap`**: the shared test host could not exercise it; `WebApiRegistrations` already owns
  the hosting contract.
* **A custom minimal endpoint returning a fixed body**: it would be a health check that is not the framework's, and
  would not grow into real checks.
* **A HealthChecks NuGet package**: unnecessary, the capability ships in the shared framework.
* **A fake failing check** to cover the `503` path: it would generate untrue behavior.

## Discrepancies with earlier ADRs

* ADR-106 D3 listed health checks as not generated; they are generated from 8.8.
* The 8.8 design stated `Microsoft.AspNetCore.Builder` suffices for `ExcludeFromDescription`; the native probe
  measured that `Microsoft.AspNetCore.Http` is required (D3).
* The design assumed the exact-paths OpenAPI assertions prove the exclusion; the probe measured the endpoints are
  absent without the call too (D3).

## Consequences and risks

* The wallet example generates 82 files; goldens are 82 files.
* The probes are unauthenticated and served in every environment; restricting them is 8.14.
* A plain-text body is not what a JSON-based monitor expects; revisit in 8.17.
