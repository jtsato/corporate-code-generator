# customer-order-service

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
dotnet restore customer-order-service.slnx
dotnet build customer-order-service.slnx
dotnet test --solution customer-order-service.slnx --no-build
```

## Run

```bash
dotnet run --project src/main/Bootstrap/Bootstrap.csproj
```
## Persistence

The generated persistence adapter is in memory and needs no external service. An active record always keeps an active parent, but only inside one running process: each instance has its own data and its own gate, so run a single instance.
## HTTP API

### Customer

| Operation | Method | Path | Purpose |
| --- | --- | --- | --- |
| `GetCustomerPage` | `GET` | `/customers` | List, filter, sort and page records |
| `GetCustomerById` | `GET` | `/customers/{id}` | Read one record |
| `GetDeletedCustomerPage` | `GET` | `/customers/deleted` | List, filter, sort and page tombstones |
| `GetDeletedCustomerById` | `GET` | `/customers/deleted/{id}` | Read one tombstone |
| `CreateCustomer` | `POST` | `/customers` | Create a record |
| `UpdateCustomer` | `PUT` | `/customers/{id}` | Replace a record |
| `PatchCustomer` | `PATCH` | `/customers/{id}` | Partially update a record |
| `DeleteCustomer` | `DELETE` | `/customers/{id}` | Delete a record |
| `RestoreCustomer` | `POST` | `/customers/{id}/restore` | Restore a tombstone |

### Order

| Operation | Method | Path | Purpose |
| --- | --- | --- | --- |
| `GetOrderPage` | `GET` | `/orders` | List, filter, sort and page records |
| `GetOrderById` | `GET` | `/orders/{id}` | Read one record |
| `GetDeletedOrderPage` | `GET` | `/orders/deleted` | List, filter, sort and page tombstones |
| `GetDeletedOrderById` | `GET` | `/orders/deleted/{id}` | Read one tombstone |
| `CreateOrder` | `POST` | `/orders` | Create a record |
| `UpdateOrder` | `PUT` | `/orders/{id}` | Replace a record |
| `PatchOrder` | `PATCH` | `/orders/{id}` | Partially update a record |
| `DeleteOrder` | `DELETE` | `/orders/{id}` | Delete a record |
| `RestoreOrder` | `POST` | `/orders/{id}/restore` | Restore a tombstone |
| `GetOrderPageByCustomer` | `GET` | `/customers/{id}/orders` | List, filter, sort and page the records of one Customer |

### Collection contract

Collection reads accept zero-based page and size values, repeatable filters, and repeatable sort terms in request order.

### Errors and language

Handled errors use {code, message, fields}; rejected values are not echoed. Messages are generated for en and pt-BR.

The in-memory adapter reports identifier and uniqueness conflicts as HTTP 409 with field names only.
## Host capabilities

The generated host exposes these process-level health checks:

| Path | Purpose |
| --- | --- |
| `/health-check/live` | Liveness |
| `/health-check/ready` | Readiness |


The OpenAPI document is served at `/openapi/v1.json` in the `Development` environment.

CORS is closed when Cors:AllowedOrigins is empty; configured origins are exact matches and do not use credentials.

## Container packaging

The generated image is `customer-order-service:0.1.0` and listens on port `8080`.

```bash
docker build -t customer-order-service:0.1.0 .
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
