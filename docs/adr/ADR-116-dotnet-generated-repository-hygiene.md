# ADR-116 — .NET Generated Repository Hygiene (`.gitignore` and `README.md`)

## Status

Accepted — Milestone 8.13. Closes gap X7 of the [.NET Parity Gap Plan](../project/DOTNET-PARITY-GAP-PLAN.md).

## Context

The `dotnet-clean-architecture` Golden Path generated a solution and a minimal
`.gitignore`, but no repository documentation. The existing ignore rules also
did not cover test reports, coverage files, NuGet package artifacts or several
user-specific Visual Studio files.

## Decision

- The `build` module emits an unconditional `.gitignore` and `README.md`.
- `.gitignore` is static and ignores only generated .NET build/test/package
  artifacts, coverage files/directories, IDE metadata and operating-system files. Project configuration
  files such as `appsettings.json`, `*.csproj` and `nuget.config` remain
  trackable.
- `README.md` is rendered from `DotNetReadmeTemplateModel`, derived by the
  .NET application transformer. The model contains only the selected modules,
  their responsibilities, actual SDK/TFM values, and capabilities present in
  that selection.
- Endpoint documentation is derived from the transformed entity route and
  operation names. Health checks and OpenAPI are documented only when the
  selected modules include the generated host.
- The README documents the current in-memory persistence, `en`/`pt-BR`
  messages, paging/filtering/sorting, CRUD and HTTP 409 conflict contract. It
  does not document Docker, CORS, CI, `.env` files or relational persistence.
- In the golden tree, `.gitignore` remains stored as `gitignore` without its
  leading dot, because a literal ignore file would hide files in the golden
  tree itself.

## Consequences

- A full generated project rises from 120 to 121 CREATE operations and the
  `build` selection from 6 to 7. Selections without `build` are unchanged;
  selections with `build` gain one README.
- Partial selections produce scoped documentation and do not claim capabilities
  belonging to unselected modules.
- Later milestones must update the README only when they change a capability it
  documents; future capabilities are intentionally outside this decision.

## Scope boundary

This milestone does not add Docker packaging, CORS, environment files,
generated CI, relational persistence, or any Java, NestJS or security-policy
change.

## Validation

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm test`
- `npm run smoke:dotnet`
- `npm run smoke:build:dotnet`
- `git diff --check`
- Golden output regenerated from the built CLI and checked byte-identically
  across two generations.
