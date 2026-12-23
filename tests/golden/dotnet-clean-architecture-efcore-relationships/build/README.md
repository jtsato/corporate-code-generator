# diamond-service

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
dotnet restore diamond-service.slnx
dotnet build diamond-service.slnx
dotnet test --solution diamond-service.slnx --no-build
```

## Run

```bash
dotnet run --project src/main/Bootstrap/Bootstrap.csproj
```
## Persistence

The generated persistence adapter uses EF Core with PostgreSQL at runtime; local development uses the generated Compose database. A sort on text follows the character codes (`COLLATE "C"`), so `B` comes before `a`, whatever the collation of the database. No index is generated for it: a table that needs one for a required attribute can have `CREATE INDEX ON <table> ("<Attribute>" COLLATE "C", "<Identifier>")`. An active record always keeps an active parent, also with several instances: a write that depends on a relationship locks the rows it relies on in one PostgreSQL transaction. A deadlock or a lost connection answers HTTP 500 and is not retried. Do not turn on `EnableRetryOnFailure`: it rejects these transactions.

### Relationships in an existing database

No migration is generated, and regenerating does not change a database that
already exists. Without a relationship column, every read and write of its entity
fails. Without the index, deleting a parent reads the whole child table while it
holds a lock. Run these steps before deploying, one statement at a time and
outside a transaction, which `CREATE INDEX CONCURRENTLY` requires:

```sql
-- customers.RegionId -> regions
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "RegionId" uuid;
-- Fill "RegionId" for the existing rows.
-- Rows without their parent. Correct them until the query returns nothing.
SELECT child."Id" FROM "customers" AS child
  WHERE child."RegionId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "regions" AS parent WHERE parent."Id" = child."RegionId");
-- Active rows of a deleted parent, which no constraint finds. Correct them too.
SELECT child."Id" FROM "customers" AS child
  JOIN "regions" AS parent ON parent."Id" = child."RegionId"
  WHERE child."DeletedAt" IS NULL AND parent."DeletedAt" IS NOT NULL;
ALTER TABLE "customers" ALTER COLUMN "RegionId" SET NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_customers_RegionId" ON "customers" ("RegionId");
ALTER TABLE "customers" ADD CONSTRAINT "FK_customers_regions_RegionId" FOREIGN KEY ("RegionId")
  REFERENCES "regions" ("Id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "customers" VALIDATE CONSTRAINT "FK_customers_regions_RegionId";
```

```sql
-- orders.BillingCustomerId -> customers
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "BillingCustomerId" uuid;
-- Fill "BillingCustomerId" for the existing rows.
-- Rows without their parent. Correct them until the query returns nothing.
SELECT child."Id" FROM "orders" AS child
  WHERE child."BillingCustomerId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "customers" AS parent WHERE parent."Id" = child."BillingCustomerId");
-- Active rows of a deleted parent, which no constraint finds. Correct them too.
SELECT child."Id" FROM "orders" AS child
  JOIN "customers" AS parent ON parent."Id" = child."BillingCustomerId"
  WHERE child."DeletedAt" IS NULL AND parent."DeletedAt" IS NOT NULL;
ALTER TABLE "orders" ALTER COLUMN "BillingCustomerId" SET NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_orders_BillingCustomerId" ON "orders" ("BillingCustomerId");
ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_customers_BillingCustomerId" FOREIGN KEY ("BillingCustomerId")
  REFERENCES "customers" ("Id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "orders" VALIDATE CONSTRAINT "FK_orders_customers_BillingCustomerId";
```

```sql
-- orders.ShippingCustomerId -> customers
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "ShippingCustomerId" uuid;
-- Fill "ShippingCustomerId" for the existing rows that have one.
-- Rows without their parent. Correct them until the query returns nothing.
SELECT child."Id" FROM "orders" AS child
  WHERE child."ShippingCustomerId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "customers" AS parent WHERE parent."Id" = child."ShippingCustomerId");
-- Active rows of a deleted parent, which no constraint finds. Correct them too.
SELECT child."Id" FROM "orders" AS child
  JOIN "customers" AS parent ON parent."Id" = child."ShippingCustomerId"
  WHERE child."DeletedAt" IS NULL AND parent."DeletedAt" IS NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_orders_ShippingCustomerId" ON "orders" ("ShippingCustomerId");
ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_customers_ShippingCustomerId" FOREIGN KEY ("ShippingCustomerId")
  REFERENCES "customers" ("Id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "orders" VALIDATE CONSTRAINT "FK_orders_customers_ShippingCustomerId";
```

```sql
-- orders.RegionId -> regions
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "RegionId" uuid;
-- Fill "RegionId" for the existing rows that have one.
-- Rows without their parent. Correct them until the query returns nothing.
SELECT child."Id" FROM "orders" AS child
  WHERE child."RegionId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "regions" AS parent WHERE parent."Id" = child."RegionId");
-- Active rows of a deleted parent, which no constraint finds. Correct them too.
SELECT child."Id" FROM "orders" AS child
  JOIN "regions" AS parent ON parent."Id" = child."RegionId"
  WHERE child."DeletedAt" IS NULL AND parent."DeletedAt" IS NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_orders_RegionId" ON "orders" ("RegionId");
ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_regions_RegionId" FOREIGN KEY ("RegionId")
  REFERENCES "regions" ("Id") ON DELETE RESTRICT NOT VALID;
ALTER TABLE "orders" VALIDATE CONSTRAINT "FK_orders_regions_RegionId";
```

### Race tests

The `*RaceTests` classes run concurrent requests on a real PostgreSQL, because
SQLite has no row locks. They read the server from `POSTGRES_TEST_CONNECTION`,
create a database with a random name there and drop it; the user must be allowed
to create databases. Without the variable they are skipped. The generated
CI starts a server for them and fails if one is skipped.

```bash
POSTGRES_TEST_CONNECTION="Host=127.0.0.1;Port=5432;Username=test;Password=test" dotnet test --solution diamond-service.slnx --no-build
```

## HTTP API

### Region

| Operation | Method | Path | Purpose |
| --- | --- | --- | --- |
| `GetRegionPage` | `GET` | `/regions` | List, filter, sort and page records |
| `GetRegionById` | `GET` | `/regions/{id}` | Read one record |
| `GetDeletedRegionPage` | `GET` | `/regions/deleted` | List, filter, sort and page tombstones |
| `GetDeletedRegionById` | `GET` | `/regions/deleted/{id}` | Read one tombstone |
| `CreateRegion` | `POST` | `/regions` | Create a record |
| `UpdateRegion` | `PUT` | `/regions/{id}` | Replace a record |
| `PatchRegion` | `PATCH` | `/regions/{id}` | Partially update a record |
| `DeleteRegion` | `DELETE` | `/regions/{id}` | Delete a record |
| `RestoreRegion` | `POST` | `/regions/{id}/restore` | Restore a tombstone |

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
| `GetCustomerPageByRegion` | `GET` | `/regions/{id}/customers` | List, filter, sort and page the records of one Region |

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
| `GetOrderPageByBillingCustomer` | `GET` | `/customers/{id}/relationships/billing-customer/orders` | List, filter, sort and page the records of one Customer |
| `GetOrderPageByShippingCustomer` | `GET` | `/customers/{id}/relationships/shipping-customer/orders` | List, filter, sort and page the records of one Customer |
| `GetOrderPageByRegion` | `GET` | `/regions/{id}/orders` | List, filter, sort and page the records of one Region |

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

The generated image is `diamond-service:0.1.0` and listens on port `8080`.

```bash
docker build -t diamond-service:0.1.0 .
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
