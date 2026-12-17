# ADR-117 — .NET Environment Configuration, CORS and Conditional OpenAPI

## Status

Accepted — Milestone 8.14. Closes gap X8 and the K1 OpenAPI exposure finding in the
[.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md).

## Decision

- The bootstrap module emits appsettings.json and appsettings.Development.json.
  Both keep AllowedHosts as * and default Cors:AllowedOrigins to an empty list.
  The base file is used for Production; the Development file is the environment-specific
  override. No environment configuration is introduced into Core or the IR.
- WebApiRegistrations receives IConfiguration. An empty Cors:AllowedOrigins list
  does not register CORS services and does not add CORS middleware. Explicit origins use
  exact WithOrigins matching and allow headers and methods without credentials.
- A single * is the only wildcard form and uses AllowAnyOrigin; credentials are never
  enabled. A wildcard mixed with an explicit origin fails at startup with a clear
  Cors:AllowedOrigins error.
- AddOpenApi remains unconditional so the service can build its OpenAPI services in every
  environment. MapOpenApi runs only when application.Environment.IsDevelopment() is true.
  Production therefore answers 404 for /openapi/v1.json; Development serves the document.
- CORS middleware is added by UseWebApi before the host maps endpoints. The generated
  Web API test host passes its configuration through the same registration contract.

## Consequences

- The full wallet generation rises from 121 to 122 CREATE operations; bootstrap rises
  from 114 to 115. The other module counts remain unchanged.
- Generated wallet and primitives test targets remain 167 and 436.
- The generated README documents Development-only OpenAPI and the closed-by-default CORS policy.
- No package, Core, IR, persistence or profile-module dependency changes are required.

## Validation

The generated-project smoke proves Production OpenAPI 404, Development OpenAPI 200, closed
default CORS, explicit-origin CORS, the lone wildcard, and rejection of a mixed wildcard list.
Goldens are regenerated from the built CLI and the required .NET and repository gates are
recorded in Current State.
