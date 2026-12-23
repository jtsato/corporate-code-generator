# ADR-119 — .NET Generated Continuous Integration

## Context

Milestone 8.15 added a multi-stage container to the .NET Golden Path, but the
generated project had no consumer-facing workflow that built the solution,
ran its tests, or proved that the image served its readiness endpoint. ADR-101
also left the restore reproducibility and NuGet Audit policy open for the CI
milestone.

The repository's own `.NET Golden Path` workflow validates the generator. It is
not a substitute for a workflow that a generated application can carry into
its own repository.

## Decision

The `build` producer emits `.github/workflows/dotnet-ci.yml` only when the
selection contains both `build` and `bootstrap`. `bootstrap` closes over
`core`, `infra-persistence` and `web-api`, so this is the smallest selection
that has a complete executable solution and container image. Structural Docker
files remain available to partial selections, but those selections do not
receive a workflow that would reference projects or a host they do not have.

The generated workflow:

- triggers on pushes to `main`, pull requests and `workflow_dispatch`;
- grants only `contents: read`;
- uses SHA-pinned `actions/checkout` and `actions/setup-dotnet` references, with
  the release tag in a trailing comment;
- installs the SDK from the generated `global.json`;
- restores, builds and tests the generated `.slnx` with the Microsoft Testing
  Platform command already validated by the repository's .NET smoke;
- builds the Docker image, starts it on `127.0.0.1:8080`, polls
  `/health-check/ready` for a bounded period, prints logs on timeout and
  always removes the container.

### Build configuration

The Build and Test steps name the same configuration, `Release`, from one
constant of the adapter. `dotnet test --no-build` looks for the binaries of the
configuration it is given, `Debug` by default. Until milestone 8.30 the Test step
named none, so on a clean checkout it ran no test and failed with exit code 1.
No gate had noticed, because the repository smokes ran their own commands, all in
`Debug`. `smoke:build:dotnet` now reads the `dotnet` commands from the generated
workflow and runs them, unchanged and in order, on a clean directory with both
persistence options, requiring the exact number of tests.

The commands of the generated README name no configuration, neither to build nor
to test, so they agree on `Debug`. The container image publishes `Release` and
runs no test.

### NuGet Audit policy

Generated projects enable:

```xml
<NuGetAudit>true</NuGetAudit>
<NuGetAuditMode>all</NuGetAuditMode>
<NuGetAuditLevel>low</NuGetAuditLevel>
```

The generated `nuget.config` declares `nuget.org` explicitly as both package
source and audit source. Local restore keeps `NU1900` through `NU1905` as
warnings so an unavailable advisory service does not make ordinary development
impossible. The generated workflow and Docker restore pass
`-p:AuditPipeline=true`; that condition promotes `NU1900`, `NU1903`, `NU1904`
and `NU1905` to errors. Low and moderate advisories remain visible warnings,
while high and critical advisories, and an unavailable or invalid audit source,
block CI. No advisory is suppressed and auditing is never disabled.

The project deliberately does not generate a NuGet lock file. Central package
management and transitive pinning remain the reproducibility mechanism chosen
by ADR-101; the generated CI does not claim lock-file reproducibility.

## Consequences

- A complete generated .NET repository has an independent build, test and
  container-serving gate.
- The generator's Docker smoke is structural by default; the repository's
  `.NET Golden Path` workflow sets `CODEGEN_REQUIRE_DOCKER_SMOKE=true` and runs
  the real image build/run gate on a runner with Docker.
- The generated workflow uses the official .NET image tags already selected by
  ADR-118. Those base-image tags are not digest-pinned in this milestone; the
  GitHub action references are pinned by commit SHA.
- The generated workflow has no NuGet cache because there is no generated lock
  file to provide a stable cache key.
- A generated partial selection without `bootstrap` remains structural and is
  not claimed to be independently runnable.

## Validation

The acceptance contract is recorded in [Quality Gates](../project/QUALITY-GATES.md)
and the measured counts and gate results in [Current State](../project/CURRENT-STATE.md).
The full wallet profile increases from `125` to `126` CREATE operations; the
`build`-only and non-host selections remain unchanged. Two full generations
must be byte-identical, the workflow YAML must parse, all `uses:` references
must be SHA-pinned, and CI must build and serve the generated image.

## Status

Accepted — Milestone 8.16.
