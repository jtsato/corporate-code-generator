# ADR-118 - .NET Container Packaging

## Status

Accepted - Milestone 8.15.

## Context

The `dotnet-clean-architecture` Golden Path generated a runnable ASP.NET Core
solution, but it did not generate the container artifacts already present in
the Java and NestJS Golden Paths. This closes parity gap X9 from the [.NET
Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md).

## Decision

The `build` module emits `Dockerfile`, `.dockerignore` and
`docker-compose.yml` unconditionally. The artifacts are structural for
partial selections; only a selection containing `bootstrap` is documented as
containerizable.

The Dockerfile is a two-stage build using
`mcr.microsoft.com/dotnet/sdk:10.0-alpine` and
`mcr.microsoft.com/dotnet/aspnet:10.0-alpine`. The SDK image uses the
published major/minor container tag because the registry does not publish
feature-band tags such as `10.0.115-alpine`; the generated `global.json` still
sets the minimum SDK feature band and permits a later feature band when the
published image advances. The adapter prepares the build
descriptors, production project paths derived from `PROJECTS_BY_MODULE`, the
Bootstrap project, restore and publish commands, the real root-namespace
assembly name, the port, readiness path, image coordinates and user/group
values. Templates only render these prepared values.

The build restores and publishes `src/main/Bootstrap/Bootstrap.csproj` to
`/app/publish`. The runtime creates the private `codegen` user and group at
UID/GID `10001` (the base image already reserves the generic `app` group),
copies the publish output with ownership, runs as `10001:10001`, sets
`ASPNETCORE_HTTP_PORTS=8080`, and exposes port `8080`. Its healthcheck polls
`/health-check/ready` with `wget`.

Compose contains one `app` service, uses `build: .`, maps `8080:8080`, tags
the image with the normalized application name and profile version, and uses
`restart: unless-stopped`. It has no `version:` key, database service or
secret. The pure image-name normalizer lowercases input, replaces each run of
non-ASCII-alphanumeric characters with `-`, and trims edge separators; it does
not change general application-name validation.

## Verification boundary

The repository smoke validates the generated Dockerfile, Compose file,
`.dockerignore`, project paths, assembly, readiness route, non-root user,
partial-selection distinction, counts and two-run determinism without calling
a container runtime. At milestone 8.15, the local Docker daemon was unavailable,
so no real image build or container run was claimed; milestone 8.16 delegated
that verification to CI. The later Release 3 readiness audit also built and ran
the generated image locally through the Docker CLI, confirming readiness on
`/health-check/ready`.

## Consequences

- The full wallet generation rises from 122 to 125 CREATE operations.
- The `build` selection rises from 7 to 10; `core`, `infra-persistence`,
  `web-api` and `bootstrap` remain 53, 72, 87 and 115 respectively.
- The golden tree contains 125 files, with the dotless golden path
  `build/dockerignore` representing `.dockerignore`.
- The generated README documents `docker build`, `docker compose up --build`,
  image coordinates, port 8080 and readiness only when `bootstrap` is selected.
- No Core, IR, persistence, package dependency or generated CI workflow is
  changed. The existing repository .NET workflow runs the structural smoke;
  generated CI remains milestone 8.16.

## Alternatives rejected

- Adding container semantics to the Core or application model: the capability
  is technology-specific build packaging.
- Hardcoding project paths or `Bootstrap.dll` in templates: the adapter owns
  project selection and derives the root-namespace assembly.
- Adding a database or runtime secrets to Compose: persistence is still in
  memory and this milestone does not introduce deployment configuration.
- Requiring Docker locally: the runtime is unavailable in the current WSL
  sandbox, so structural verification is the honest local gate.
