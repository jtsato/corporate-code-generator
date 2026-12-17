# ADR-112 — Input and Output-Path Hardening

## Status

Accepted — Hardening Package 1 (between milestones 8.11 and 8.12). Extends the .NET precedent of
[ADR-102](ADR-102-dotnet-solution-skeleton.md) (a coded model validator that runs before any template renders) to the Java and
NestJS Golden Paths, and keeps the dependency direction of [ADR-096](ADR-096-architecture-lint-gate.md).

## Context

An external audit was reviewed and these findings were reproduced on the built CLI:

1. The model schema only requires `minLength: 1` for `application.name` and `application.namespace`. The Java profiles wrote
   `application.namespace` into package paths and `pom.xml` (a value such as `io.x</groupId><evil>1</evil><groupId>y` injected
   POM elements) and the NestJS profile wrote `application.name` into `package.json`, the `Dockerfile`, `docker-compose.yml`
   and the generated `.github/workflows/node-ci.yml` (a name such as `wallet/../../../escape`). Only the .NET profile validated
   them (`DOTNET002`, `DOTNET005`).
2. `validateFilePlanTargetPath` and `ensureSafeRelativePath` duplicated the same four checks and accepted control characters,
   Windows-invalid characters, empty segments, trailing dot or space segments and Windows device names. On Windows a plan with `<`
   in a path passed validation, wrote 14 files and then failed with `IO004`: partial output.
3. `FILEPLAN002` was case-sensitive, `SimpleOutputPathResolver` read `variables[identifier]` without `Object.hasOwn`, and
   `ProfileResolver` and `TemplatePackResolver` joined an unvalidated id into a path before checking existence.

Generated output does not change: every golden is byte-identical.

## Decision

### D1 — One portable path rule in the Core

`validatePortableRelativePath(path, subject)` (`packages/core/src/paths/PortableRelativePath.ts`) is the single owner. The file
plan (`FILEPLAN001` for a blank path, `FILEPLAN003` otherwise) and the output path resolver (`TEMPLATE008`) both call it, keeping
their classes, codes and the messages that existed. New rules, after the old ones: no control characters (U+0000-001F, U+007F),
no `< > : " | ? *`, no empty segment (`a//b`, a trailing `/`), no segment ending in `.` or a space, and no Windows reserved device
name (`CON PRN AUX NUL COM1-9 LPT1-9`, case-insensitive, judged on the part before the first `.`, so `con.txt` is rejected).
Messages never echo the path, only the reserved name. Output patterns pass through the same rule; all 282 patterns and 1015
generated paths of every profile and example pass. A colon that is not a drive letter (`src/a:b`) is no longer legal.

### D2 — Case-insensitive `FILEPLAN002`

Targets are compared by `toLowerCase()`. An exact duplicate keeps its message; a case-only duplicate reports that it differs
only in letter case from operation N. Same code, same `operationIndex`.

### D3 — `Object.hasOwn` for output variables

`{{ constructor }}`, `{{ toString }}` and the like fail with `TEMPLATE008` "Missing output variable" instead of resolving to an
inherited property.

### D4 — Identifier guard before any path join

`isSafeResourceId` (`^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9_-])?$`: one segment, no trailing dot because Windows would drop it)
runs first in `ProfileResolver.resolve` (`PROFILE001`) and `TemplatePackResolver.resolve` (`TEMPLATE001`), before `join` and
`exists`.

### D5 — Safe display of user values

`displayValue(value, 48)` quotes a value, escapes control characters and truncates, so a message cannot carry a terminal escape
sequence or megabytes of text. The new validators and guards use it; the .NET validator is unchanged.

### D6 — Where the validators run

Grammar is technology-specific, so it lives in the adapters; the Core only gets the generic rules above. Both validators mirror
`DotNetModelValidationError` (`issues` of `{code, message, path}`, aggregated in order, thrown once); the CLI already prints
`issues`. The JSON schema stays technology-agnostic. `validate` stays profile-agnostic, so the grammar applies at generation, as
with `DOTNET001`-`DOTNET020`.

- Java: `JavaModelValidator` runs as the first statement of `produce()` in all ten Java producers (they have no shared
  transformer). A unit test enumerates every `*ArtifactProducer` the package exports and asserts each rejects an unsafe model, so
  a new producer cannot skip it.
- NestJS: `NestJsModelValidator` runs in `NestJsEntityTransformer.transformApplication`, which all five producers use.

### D7 — Java grammar (`JAVA001`-`JAVA007`)

| Field | Rule | Code |
| --- | --- | --- |
| `namespace` | required | `JAVA001` |
| `namespace` | every segment `^[a-z][a-z0-9_]*$` (ASCII, lower case; empty segments included) | `JAVA002` |
| `namespace` | at least 2 segments (the Maven groupId is the namespace without its last segment) | `JAVA003` |
| `namespace` | no segment is a Java keyword or literal | `JAVA004` |
| `name` | `^[A-Za-z][A-Za-z0-9]*(?:[._-][A-Za-z0-9]+)*$` (artifactId and the `<Name>Application` class) | `JAVA005` |
| `name` | not a YAML 1.1 scalar word (`true false yes no on off null y n`, any case) | `JAVA006` |
| `namespace` / `name` | at most 128 / 64 characters | `JAVA007` |

Lower case only is deliberate: Java allows upper case, but every example, golden and the Maven groupId convention are lower case,
and it avoids case-insensitive file system collisions.

### D8 — NestJS grammar (`NESTJS001`-`NESTJS003`)

`name` must match `^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$` (`NESTJS001`: a valid npm package, Docker image and container, Compose
and PostgreSQL name; no scope, no `.`, no upper case, no leading digit), must not be a YAML scalar word (`NESTJS002`) and has at
most 63 characters (`NESTJS003`, the PostgreSQL identifier limit, stricter than npm's 214). `application.namespace` is not read
by the NestJS profile and stays unvalidated.

## Consequences

- Models that were accepted but unsafe or ill-formed are rejected before any file is planned: upper-case or single-segment Java
  namespaces, names with `/`, spaces or leading digits, NestJS names with upper case, `.` or a scope.
- Existing tests changed because the behavior changed: the `src/a:b` path case, the single-segment namespace and the missing
  namespace producer cases now assert `JavaModelValidationError`. `deriveMavenGroupId` keeps its own guard as defense in depth.

## Not decided here (follow-up)

- Entity and attribute name grammar for Java and NestJS (they also reach paths and code; `toJavaTypeName` still throws plain
  Errors). The shared path rule already blocks path-level abuse.
- Path length limits, the `CONIN$`/`CONOUT$` device names, `NodeFileWriter` changes, YAML alias limits.
