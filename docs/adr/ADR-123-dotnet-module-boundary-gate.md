# ADR-123 - .NET Module Boundary Gate

## Status

Accepted - Milestone 8.20.

## Context

The `dotnet-clean-architecture` Golden Path already uses project references as
compile-time boundaries and its native build smoke compiles every selection
that includes `build`. The existing structural smoke also checks selected
artifacts and several Core, Web API and persistence invariants, but it did not
systematically cover every module selection, persistence option or audited
variant. This left X14 and ADR-101 open decision 18 unresolved.

## Decision

X14 is enforced repo-side. The existing
`tests/smoke/dotnet-clean-architecture.smoke.test.ts` now generates the five
module selections for both `memory` and `efcore`, for both the ordinary and
audited wallet models. It checks the generated file count, the selected project
set, the `.slnx` project set for complete profiles, the direct
`ProjectReference` graph and production-source imports.

The enforced graph is:

* Core has no project reference.
* Infra.Persistence references only Core.
* EntryPoint.WebApi references only Core and the ASP.NET Core shared framework.
* Bootstrap references Core, EntryPoint.WebApi and Infra.Persistence.
* Each generated test project references only its corresponding production
  project.

Core cannot import Microsoft or outer application layers. Infra.Persistence
cannot import Web API or Bootstrap; its EF Core variant may import EF Core
framework namespaces. EntryPoint.WebApi cannot import Infra.Persistence or
Bootstrap. Bootstrap is the sole composition root. `TimeProvider` remains
confined to Bootstrap for audited output.

The gate contains three temporary negative cases: an injected Web API to
Infra.Persistence project reference, an injected Web API to Infra.Persistence
namespace import, and an injected `Microsoft.Extensions` import in EF Core
Infra.Persistence. All must be rejected. The mutations are made only in
temporary generated trees and are removed during test teardown.

No architecture-test project is generated. Project references are the consumer
build enforcement, while the repo-side gate protects the generator against
selection and template-placement regressions. A generated suite would duplicate
the current rules and add generated dependencies without covering a current
module boundary gap.

## Consequences

* Generated output, templates, producers, package dependencies and goldens do
  not change.
* The gate covers 20 module-selection combinations and four complete-profile
  direction checks: two persistence options by two model variants.
* EF Core imports are allowed only under `Microsoft.EntityFrameworkCore`;
  unrelated `Microsoft.*` namespaces remain outside the persistence boundary.
* The generated project is not protected from boundary violations introduced by
  a consumer after generation; that is an explicit residual limitation.
* The native .NET build and generated-project smokes remain required. They prove
  compiler enforcement and runtime behavior; this gate proves generator-side
  selection and source-boundary invariants without requiring the SDK.

## Alternatives rejected

* **Generated architecture-test project:** rejected for duplication and added
  consumer dependencies; revisit if the profile gains sublayers within a
  project.
* **Project references only:** rejected because the compiler does not validate
  unselected-module generation or the generator's source/import policy.
* **A separate boundary script/workflow step:** rejected for this milestone;
  the existing .NET structural smoke is already part of the default unit
  project and the .NET workflow.

## Validation

The wallet inventories remain `153` (memory), `156` (EF Core), `156` (audited
memory) and `159` (audited EF Core). The boundary matrix asserts the module
inventories `10/72/97/108/142` and `10/72/99/108/145` for the ordinary model,
and `10/73/98/109/145` and `10/73/100/109/148` for the audited model.

The focused validation is `npm run smoke:dotnet`, with the existing typecheck,
build, unit suite, persistence smoke, native solution build smoke and
`git diff --check` gates retained.
