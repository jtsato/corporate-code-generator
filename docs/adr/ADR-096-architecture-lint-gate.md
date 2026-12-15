# ADR-096 — Architecture Lint Gate

## Status

Accepted — maintenance sweep, item 12.

## Context

The architecture's dependency direction (`CLI -> Core`, adapters and the
template engine and file writer depending on Core contracts only, Core free of
technology) was enforced by review and by convention. Nothing failed when a
file broke it. The repository declared no linter at all, and
[QUALITY-GATES.md](../project/QUALITY-GATES.md) said so explicitly.

The rule worth automating is narrow and structural. Style is not the problem
here and a style linter would add noise and maintenance without protecting an
invariant.

## Decision

Add a root ESLint flat configuration, `eslint.config.mjs`, run by
`npm run lint` over `packages/*/src/**/*.ts`. It uses the `typescript-eslint`
parser and a single built-in rule, `no-restricted-imports`. There are no
stylistic rules and no type-aware rules, so the gate needs no TypeScript
program and runs in seconds. Tests, goldens, template packs, generated output
and build output are not linted.

The rule set, per package:

| Package | Forbidden |
| --- | --- |
| `core` | Every `@corporate-code-generator/*` package; `nunjucks` and its subpaths; `fs`, `node:fs`, `fs/promises`, `node:fs/promises`, `fs-extra`, `graceful-fs`; `child_process`, `node:child_process`; CLI and framework packages and their subpaths (`@nestjs/*`, `commander`, `yargs`, `cac`, `clipanion`, `@oclif/core`, `typeorm`, `express`). |
| `adapter-java`, `adapter-nestjs`, `adapter-dotnet` | Every workspace package except `@corporate-code-generator/core`; `nunjucks` and its subpaths. |
| `template-engine-nunjucks`, `file-writer-node` | Every workspace package except `@corporate-code-generator/core`. |
| all four rows above | Relative imports that reach into another package's `src` or `dist`, go through a `packages/` segment, or name a sibling package directory (`../adapter-java`, `../../core`, and so on). |

`cli` is not restricted: it is the composition root and may depend on every
package.

### Known deviations

> Closed by [ADR-097](ADR-097-core-filesystem-port.md): the six files below now
> use the `FileSystemReader` port and the deviation list was removed from the
> lint configuration. The text below is the historical record.

Core currently reads files with `node:fs/promises` in six loaders. Changing
production code is outside this decision, so the filesystem restriction is
scoped to exclude exactly these files, and applies to every other file in
Core:

- `packages/core/src/parser/ModelLoader.ts`
- `packages/core/src/profiles/ProfileLoader.ts`
- `packages/core/src/profiles/ProfileResolver.ts`
- `packages/core/src/schema/ModelSchemaRegistry.ts`
- `packages/core/src/template-packs/TemplatePackLoader.ts`
- `packages/core/src/template-packs/TemplatePackResolver.ts`

These are deviations from invariant 1 of `AGENTS.md`, recorded rather than
approved. The list may shrink when the loaders move behind an abstraction; it
must not grow. All other restrictions apply to these files as well.

## Consequences

- A new forbidden import fails `npm run lint` locally and in both jobs of the
  continuous integration workflow, immediately after dependency installation.
- Two devDependencies are added: `eslint` and `typescript-eslint`.
- The gate sees static `import`/`export ... from` specifiers only. It does not
  detect `import()` expressions, even with a literal specifier such as
  `await import("node:fs")`; `require` calls; a dependency smuggled through a
  re-export from an allowed package; or a dependency declared in
  `package.json` but unused. Framework and filesystem packages that are not on
  the lists above are not caught either; extend the lists when a new
  technology enters the repository.
- The relative-escape pattern and the per-package file globs in
  `eslint.config.mjs` name the workspace package directories explicitly. A new
  workspace package must be added to both, or it is neither restricted nor
  protected.
- It does not replace ArchUnit for generated Java, nor the generated NestJS
  boundary lint; it guards this repository's own packages.

## Alternatives considered

- **`eslint-plugin-import-x` or `eslint-plugin-boundaries`.** More expressive
  for layering, but an extra dependency for rules the built-in rule states
  directly.
- **`dependency-cruiser`.** Capable, but a separate tool and configuration
  language for a handful of rules.
- **A broad recommended rule set.** Rejected: it protects no architectural
  invariant and would generate unrelated findings to triage.
- **Fixing the core filesystem deviations now.** Out of scope for a gate
  introduction; recorded above instead.

## Validation

`npm run lint` exits 0 on the current code. The gate was proven non-vacuous by
temporarily adding a `nunjucks` and a `node:fs/promises` import to a Core file
outside the deviation list, a `@corporate-code-generator/cli` import to an
adapter, a workspace import to Core, and a `../../core/src` relative import to
the file writer; each was reported by name and the files were restored.
