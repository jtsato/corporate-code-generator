# ADR-122 - .NET Auditing

## Status

Accepted - Milestone 8.19.

## Context

The .NET Golden Path already supports both in-memory and EF Core persistence,
soft delete and restore. The remaining parity gap is opt-in auditing of an
entity's creation and last-update timestamps. The timestamp source must be
deterministic in generated tests, independent of the persistence option, and
must not make the technology-agnostic Core depend on the .NET hosting layer.

## Decision

The application model accepts `audited: true` per entity. An audited entity
gets nullable `CreatedAt` and `UpdatedAt` values in its Core model and
persistence record, while its ordinary REST response exposes both values as
required read-only fields. Requests, commands, and tombstones do not expose
or accept either timestamp.

Core owns the `IClock` port in `Core.Commons.Time`, with one operation,
`GetUtcNow()`, returning `DateTimeOffset`. Bootstrap owns the technology
adapter `TimeProviderClock`, which delegates to the BCL `TimeProvider`; the
generated composition root registers `TimeProvider.System` and the adapter.
Core never references `TimeProvider`.

Create reads the clock once and assigns the same instant to both timestamps.
Update and PATCH read the clock once for `UpdatedAt`, set `CreatedAt` to null
in the command result, and let the persistence mapper/repository preserve the
stored creation timestamp. Soft delete uses the injected clock for audited
entities; tombstones remain timestamp-free.

The capability is emitted only when an entity is audited. Non-audited models
retain byte-identical generated output, including the existing memory and EF
Core variants. The generated memory and EF Core projects share the same Core
contract and receive independent audited golden trees and native test coverage.

## Consequences

* Generated consumers can test time-dependent behavior through a stable Core
  port without coupling Core to ASP.NET Core or `TimeProvider`.
* Auditing is explicit per entity and adds no timestamp fields to write
  contracts or deleted representations.
* The memory and EF Core persistence options keep the same REST and timestamp
  semantics.
* Audited generation adds three artifacts to the full profile: the Core clock
  port, the Bootstrap adapter, and its Bootstrap test. Existing non-audited
  output remains unchanged.

## Alternatives rejected

* Calling `DateTimeOffset.UtcNow` from Core or a use case: rejected because it
  prevents deterministic tests and bypasses the application clock seam.
* Injecting BCL `TimeProvider` into Core: rejected because Core must remain
  technology-agnostic; the adapter belongs in Bootstrap.
* Accepting client-supplied timestamps: rejected because the fields are
  server-managed audit data.
* Adding timestamps to tombstones: rejected because deleted representations
  remain separate from the active entity contract and only carry deletion
  metadata.
* Generating the clock for every entity: rejected because the clock is a
  shared capability; only audited entities receive timestamp behavior.

## Validation

The milestone is validated by the memory and EF Core audited golden trees
(`156` and `159` files, `14/14` golden assertions), the auditing smoke (`3/3`,
including the original native suites of `171/171` and `170/170`), preservation
of the non-audited goldens (`29/29`) and .NET smoke (`14/14`), the complete
test suite, lint, typecheck, build and `git diff --check`. The Release 3
readiness audit reconfirmed the audited native suites at `175/175` and
`174/174`, and added exact test-summary assertions to the auditing smoke.
