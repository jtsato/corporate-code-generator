# ADR-110 — .NET CRUD: Update, Partial Update and Delete

## Status

Accepted — Milestone 8.10. Closes gap X4 of the [.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md). Cites
[ADR-103](ADR-103-dotnet-core-use-cases-and-unit-tests.md) (gateways return null, use cases throw),
[ADR-105](ADR-105-dotnet-web-api-entrypoint-and-error-contract.md) (`FieldViolation`, `ValidationException`),
[ADR-106](ADR-106-dotnet-bootstrap-wiring-and-generated-project-gate.md) D11 (the curated framework type-name lists) and
[ADR-109](ADR-109-dotnet-localization.md) (the message catalog). Release 3 stays open (see D10).

## Context

Until milestone 8.9 the generated .NET application could only create an entity and read it (by identifier or as a page).
The Java Golden Paths generate `PUT`, `PATCH` and `DELETE` ([ADR-047](ADR-047-update-runtime-integration.md),
[ADR-049](ADR-049-delete-runtime-integration.md), [ADR-051](ADR-051-rest-patch-integration.md)) and NestJS generates the
same three routes ([ADR-082](ADR-082-nestjs-crud-integration.md)). The .NET references have no update or delete in the
implemented domains, so the contract comes from the Java and NestJS paths.

Milestone 8.10 adds `PUT /<entities>/{id}`, `PATCH /<entities>/{id}` and `DELETE /<entities>/{id}` to
`dotnet-clean-architecture`. The module list, `profile.yaml`, `GenerateCommand.ts`, `packages/core`, `Program.cs`, every
`.csproj`, `appsettings.json`, the CI workflows and the Java and NestJS packs and goldens are unchanged.

## Decision

### D1 — Layers

Per entity, Core gains an update, a partial-update and a delete command with a validator, a use case interface and a use
case, plus `IUpdate<T>Gateway` and `IDelete<T>Gateway`. There is no patch gateway: the patch use case reads through
`IGet<T>ByIdGateway`, merges, and writes through `IUpdate<T>Gateway`. Gateways return null (update) or `false`
(delete) for an unknown identifier and the use case throws `NotFoundException`, as ADR-103 settled. Infra.Persistence
gains `Update<T>Provider` and `Delete<T>Provider`; the in-memory repository gains `ReplaceAsync` and `RemoveAsync`.

### D2 — Status codes

`PUT` and `PATCH` answer `200` with the stored entity. `DELETE` answers `204` with an empty body. An unknown identifier
answers `404` for all three, a repeated `DELETE` and a `GET` afterwards answer `404`, a validation failure answers `400`
with the existing `ResponseStatus` contract. `PUT` is not `204`: the Java and NestJS paths answer with a body.

### D3 — Identifier

The path identifier wins on `PUT` and `PATCH`; an `id` in the body is ignored (the request models carry no identifier).
A malformed path identifier answers `400` on the field `id` and never echoes the value.

### D4 — PUT is a full replacement

The update request carries every non-identifier attribute. A missing required value is a `FieldViolation` with the
existing `<type>.<attr>.required` key. The replacement keeps the entity's slot sequence, so its position in a page is
unchanged.

### D5 — PATCH has the Java semantics

The user chose the Java contract:

* an absent field is unchanged;
* an explicit `null` on an optional attribute clears it;
* an explicit `null` (or a blank string) on a required attribute answers `400` with the existing
  `<type>.<attr>.required` key;
* a patch with no field answers `400` with the new key `common.patch.field.required`, field `command`, text "At least
  one field must be provided." (pt-BR "Pelo menos um campo deve ser informado.").

Presence is tracked in the web request model with a C# 14 `field` semi-auto property
(`{ get; init { field = value; XProvided = true; } }`) and a `[JsonIgnore]` flag per attribute, which System.Text.Json
sets only when the property appears in the body. The command carries the value and a `<Name>Provided` flag, so Core
stays framework-free. Measured under SDK 10.0.116: `{}` leaves every flag false, `{"x":null}` sets the flag with a null
value, a wrong type answers `400` with the field name, and the OpenAPI document shows only the real property. The
`field` keyword worked on all eight primitive types, including the datetime property with a `[JsonConverter]`.

An entity whose only attribute is the identifier keeps `PATCH`; it always answers `400` (empty patch), and a test
covers it.

### D6 — Rules decide, templates render

`CrudRules.ts` holds the decisions (`providedName`, the "nothing supplied" condition, the merged value); the
transformer prepares `mutableProperties`, `updatedInitializers`, the patch test cases and the web request bodies.
Templates only iterate, so the single template conditional stays `{%- if folder.projects.length %}`.

### D7 — Catalog and violations

One key is added per locale (18 for the wallet, 17 before): `common.patch.field.required`. The 8.9 completeness test
passes unmodified.

### D8 — A shared endpoint-test gateway fake

A minimal-API endpoint whose use case interface is not registered makes the whole route table throw, so every route
answers `500`. Measured with a probe. Every use case an endpoint file maps must therefore be registered in every
endpoint-test host. Instead of repeating six registrations in each test, the pack adds one `internal sealed class
Fake<T>Gateway` per entity (`Stored`, `ReceivedPages`, `ReceivedFilters`, explicit implementation of the five
gateways, and `StartAsync()` registering all six use cases). The three existing endpoint test files use it, which is why
they change (accepted by the coordinator). `[FromServices]` was rejected: it needs `Microsoft.AspNetCore.Mvc`, a new
namespace that would regenerate the type-name lists.

### D9 — Framework names

`NoContent` and `JsonIgnore` join the curated web API type-name list (29 to 31). Their namespaces were already imported
and listed, so the lists are not regenerated; the staleness checks passed unmodified.

### D10 — Release readiness and counts

Milestone 8.10 closes gap X4. Release 3 is not complete: sorting, uniqueness and `409`, repository hygiene, environment
configuration, containers, generated CI, relational persistence, soft delete, auditing and the module boundary gate stay
planned. Templates: 27 added (113 in the pack). Generated files for the wallet: 113 (86 before). Goldens: 27 added, 11
changed, 75 unchanged. The wallet passes 133 tests (98 before) and the primitives model 336 (215 before). Generated type
names per entity: 44 (26 before). Dry-run counts are in
[CURRENT-STATE](../project/CURRENT-STATE.md#milestone-810-validation).

## Divergences from the Java and NestJS contracts

1. NestJS rejects `null` on every field of a patch; .NET follows the Java rule (null clears an optional attribute).
2. The empty-patch violation is reported on the field `command`, the name of the command parameter.
3. No `409` for a conflicting update: uniqueness and the identifier conflict are milestone 8.12.
4. `DELETE` is not idempotent: a repeated delete answers `404`, as the Java path does.

## Alternatives rejected

* **`[FromServices]` on handler parameters**: needs `Microsoft.AspNetCore.Mvc` (D8).
* **A patch gateway**: a second write path for the same record; the merge belongs to the use case.
* **`JsonElement` or an `Optional<T>` wrapper for presence**: more template-visible logic and a new wire shape.
* **Idempotent delete (`204` for an unknown id)**: hides a client error; the Java path answers `404`.
* **`204` for `PUT`**: the other Golden Paths answer with the stored entity.
* **`409` now**: requires the uniqueness rules of 8.12.

## Consequences and risks

* The generated web API request models for patch use a C# 14 feature (`field`); the pinned SDK supports it. A future SDK
  that changes the keyword would fail the generated build, caught by `smoke:build:dotnet`.
* The shared fake couples the endpoint tests to one file per entity; a new use case must be registered in `StartAsync`.
* Core update and delete tests multiply with the attribute count; the counts are asserted exactly by the build smoke.
