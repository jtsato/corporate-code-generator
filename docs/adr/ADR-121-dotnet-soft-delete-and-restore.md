# ADR-121 - .NET Soft Delete and Restore

## Status

Accepted - Milestone 8.18.

## Context

Milestone 8.17 added the `memory` and `efcore` persistence variants behind the
same Core gateway contracts. The next parity gap is soft deletion and restore.
The contract must not diverge when the persistence option changes, and a
deleted identifier must remain reserved while business unique values may be
reused.

## Decision

The `dotnet-clean-architecture` profile emits soft delete and restore
unconditionally for both persistence options. `DELETE /{entities}/{id}` keeps
the row as a tombstone and returns `204` once; a repeated delete, an update, or
an ordinary read of that identifier returns `404`.

Deleted data is available only through the explicit routes
`GET /{entities}/deleted`, `GET /{entities}/deleted/{id}`, and
`POST /{entities}/{id}/restore`. Deleted responses use a separate Core
`{Entity}Tombstone` model and Web API response so active responses never expose
`deletedAt`. A tombstone retains the business fields and its UTC
`deletedAt` value; it does not expose the persistence-only deletion scope.

Restore returns `204` for a deleted row, `404` for an unknown identifier, and
`409` when the row is already active or a business unique value is occupied by
another active row. The identifier remains reserved by tombstones. Attribute
unique values and unique groups are scoped to active rows and become reusable
after deletion; restoring performs the same conflict checks as create and
update.

The persistence seam carries `DeletedAt` and `DeletionScope`. In-memory reads
filter active rows explicitly. EF Core configures the same active scope in the
entity and uses composite unique indexes with `DeletionScope`; ordinary
queries filter active rows, while deleted queries opt into tombstones. The
delete provider stamps `DateTimeOffset.UtcNow`. A clock abstraction remains
the subject of milestone 8.19 and is not introduced here.

The OpenAPI and registration models include all five routes and the three new
use-case/gateway/provider registrations per entity. Route declarations place
the deleted routes and restore before the `/{id}` route so minimal-API matching
cannot treat them as identifiers.

## Consequences

* The REST contract is identical for `memory` and `efcore`.
* Soft-deleted records occupy storage until an external retention policy is
  provided; physical purge is intentionally outside this milestone.
* Existing identifier and business uniqueness semantics are preserved across
  delete, create, update and restore.
* The default wallet output grows from 126 to 153 files; the EF Core output
  grows from 129 to 156. Both variants keep the same Core and Web API contract.

## Alternatives rejected

* Physical deletion: rejected because it loses the tombstone and prevents
  deleted-only queries and restore.
* Exposing `deletedAt` on the ordinary entity response: rejected because the
  active and tombstone representations have different contracts.
* Releasing the identifier on delete: rejected because a new record could make
  restore ambiguous and would diverge from the Java and NestJS contracts.
* A persistence-specific REST contract: rejected because the option must not
  change generated behavior.
* `TimeProvider` in this milestone: deferred to 8.19 so the timestamp seam is
  introduced once and shared with auditing.

## Validation

Acceptance includes generated Core unit tests, memory and EF Core provider
tests, composition-root and OpenAPI tests, the default and EF Core golden
trees, deterministic generation, module-inventory smokes, native generated
project build/test validation, and the soft-delete HTTP lifecycle. Local CI is
not a release gate for this ADR; the repository workflow remains independent.
