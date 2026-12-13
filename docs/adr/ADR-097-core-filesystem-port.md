# ADR-097 — Core Filesystem Port

## Status

Accepted — round 2, item A. Closes the known deviations recorded in
[ADR-096](ADR-096-architecture-lint-gate.md).

## Context

ADR-096 recorded six Core files that read the filesystem directly with
`node:fs/promises` (`ModelLoader`, `ProfileLoader`, `ProfileResolver`,
`ModelSchemaRegistry`, `TemplatePackLoader`, `TemplatePackResolver`). That
contradicts invariant 1 of `AGENTS.md`: Core must not depend on a concrete
filesystem where an abstraction is appropriate. The lint gate tolerated them
through an explicit list that "may shrink; must not grow".

## Decision

- Core declares a read-only port, `FileSystemReader`
  (`packages/core/src/io/FileSystemReader.ts`), exported as a type:
  `readText(path): Promise<string>` (UTF-8; rejects with the underlying error,
  unwrapped) and `exists(path): Promise<boolean>` (`fs.access` semantics: true
  for files and directories). It has no listing or stat operation.
- `NodeFileSystemReader` implements it in the existing `file-writer-node`
  package. That package is now the Node filesystem adapter (read and write);
  its name is historical and is not changed here.
- The reader is a required constructor argument, because Core cannot default to
  a Node implementation: `new ModelLoader(reader)`, `new ProfileLoader(reader)`,
  `new ProfileResolver(profilesDirectory, reader, loader = new ProfileLoader(reader))`,
  `new TemplatePackLoader(reader)`,
  `new TemplatePackResolver(templatePacksDirectory, reader, loader = new TemplatePackLoader(reader))`.
  The CLI commands default to `new NodeFileSystemReader()`.
- Resolvers use `reader.exists` instead of `access` plus `try/catch`; error
  codes and messages are unchanged. Errors are not wrapped, so a missing model
  file still prints `Error ENOENT: ...`.
- `ModelSchemaRegistry` performs no I/O. The schema moved from
  `packages/core/schemas/1.0/model.schema.json` to
  `packages/core/src/schema/1.0/model.schema.json` and is imported with
  `import ... with { type: "json" }`; `get()` keeps its async signature. The
  stray duplicate `packages/core/schemas/schemas/` tree was deleted. The Core
  `tsconfig.json` includes `src/**/*.json` so the composite build emits the
  schema into `dist`.
- `node:path` (`join`, pure string manipulation) remains allowed in Core.
  `node:url` no longer appears in Core.
- The lint gate drops the deviation list. Every file under `packages/core/src`
  is subject to the filesystem restriction, whose message now points to the
  `FileSystemReader` port.
- Core tests use an in-memory reader (`packages/core/tests/support`) and never
  import `file-writer-node`.

## Consequences

- Core has no filesystem dependency; `grep -rnE "node:fs|from \"fs|node:url" packages/core/src` is empty.
- JSON import attributes (`with { type: "json" }`) are stable on the supported
  Node 22.13+ floor; CI should confirm no `ExperimentalWarning` appears.
- Out of scope: renaming `file-writer-node`, a `FileWriter` port, and lint
  rules for other Node built-ins.
