# wallet-service

C#/.NET Clean Architecture service generated from an application model.

## Scope

This selection includes the generated host and its complete application composition.

## Runtime

- .NET SDK 10.0.115
- Target framework net10.0
- C# language version 14

## Selected modules

| Module | Responsibility | Depends on |
| --- | --- | --- |
| `build` | SDK, package configuration and the solution file. | nothing |
| `core` | Framework-free domain models, use cases, validation and gateway ports. | nothing |
| `infra-persistence` | In-memory persistence models, repositories, mappers and gateway providers. | `core` |
| `web-api` | Minimal API endpoints, request/response models, presenters and the error contract. | `core` |
| `bootstrap` | ASP.NET Core host and composition root. | `core`, `infra-persistence`, `web-api` |


## Requirements

- .NET SDK 10.0.115
- target framework net10.0

## Build and test

```bash
dotnet restore wallet-service.slnx
dotnet build wallet-service.slnx
dotnet test --solution wallet-service.slnx --no-build
```

## Run

```bash
dotnet run --project src/main/Bootstrap/Bootstrap.csproj
```
## Persistence

The generated persistence adapter uses EF Core with PostgreSQL at runtime; local development uses the generated Compose database.
## HTTP API

### Wallet

| Operation | Method | Path | Purpose |
| --- | --- | --- | --- |
| `GetWalletPage` | `GET` | `/wallets` | List, filter, sort and page records |
| `GetWalletById` | `GET` | `/wallets/{id}` | Read one record |
| `GetDeletedWalletPage` | `GET` | `/wallets/deleted` | List, filter, sort and page tombstones |
| `GetDeletedWalletById` | `GET` | `/wallets/deleted/{id}` | Read one tombstone |
| `CreateWallet` | `POST` | `/wallets` | Create a record |
| `UpdateWallet` | `PUT` | `/wallets/{id}` | Replace a record |
| `PatchWallet` | `PATCH` | `/wallets/{id}` | Partially update a record |
| `DeleteWallet` | `DELETE` | `/wallets/{id}` | Delete a record |
| `RestoreWallet` | `POST` | `/wallets/{id}/restore` | Restore a tombstone |

### Collection contract

Collection reads accept zero-based page and size values, repeatable filters, and repeatable sort terms in request order.

### Errors and language

Handled errors use {code, message, fields}; rejected values are not echoed. Messages are generated for en and pt-BR.

The relational adapter reports identifier and uniqueness conflicts as HTTP 409 with field names only.
## Host capabilities

The generated host exposes these process-level health checks:

| Path | Purpose |
| --- | --- |
| `/health-check/live` | Liveness |
| `/health-check/ready` | Readiness |


The OpenAPI document is served at `/openapi/v1.json` in the `Development` environment.

CORS is closed when Cors:AllowedOrigins is empty; configured origins are exact matches and do not use credentials.

## Container packaging

The generated image is `wallet-service:0.1.0` and listens on port `8080`.

```bash
docker build -t wallet-service:0.1.0 .
docker compose up --build
```

The container readiness probe is `/health-check/ready`.
## Continuous integration

`.github/workflows/dotnet-ci.yml` restores the generated solution with NuGet Audit mode
`all` at level `low`, builds it, runs the Microsoft
Testing Platform tests, and builds and probes the container image. Audit codes
`NU1900`, `NU1903`, `NU1904`, `NU1905` fail the generated CI; lower-severity
advisories remain visible as warnings.
## Regenerating

This project is generated. Prefer changing the application model and regenerating over editing generated files by hand.
