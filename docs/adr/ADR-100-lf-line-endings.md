# ADR-100 — LF Line Endings on Every Platform

## Status

Accepted.

## Context

Every committed text file is stored with LF line endings. The repository had no `.gitattributes`,
so a checkout on Windows with `core.autocrlf=true` wrote them to disk with CRLF.

Templates are read from the working tree, and the build precompiles them from there
([ADR-098](ADR-098-startup-performance.md)). The generated output therefore inherited the
checkout's line endings: generating `examples/nestjs-wallet-service` with the
`nestjs-clean-architecture` profile on such a checkout produced 127 files, and all 127 contained
CR. The same declared inputs produced different bytes on Windows and Linux, which contradicts the
determinism invariant in AGENTS.md: generation must not depend on undeclared environment state.

The tests did not notice. The golden comparisons and the schema-validator drift test replaced
`\r\n` with `\n` before comparing — the platform line-ending normalization that
[ADR-010](ADR-010-golden-tests.md) allows only when explicitly defined and justified. Two
producer tests that compare multi-line template excerpts did fail on such a checkout, which is how
the problem surfaced.

## Decision

- Add a root `.gitattributes` with `* text=auto eol=lf`. Git stores and checks out every text file
  with LF on every platform, whatever `core.autocrlf` says. No committed blob changes:
  `git add --renormalize .` produced no diff.
- Remove the CRLF normalization from the comparisons against committed files: the in-process golden
  tree fixture, the CLI, Java multi-module, NestJS, auditing and persistence golden smokes, the Java
  multi-module build integration test, and the schema-validator drift test. They now compare bytes.
  ADR-010's line-ending normalization is no longer used.

`run.cmd` and the Java `run.cmd` template and golden keep LF, as committed; giving batch files CRLF
would change generated output and is a separate decision.

## Consequences

- Generation is byte-identical across platforms for the same declared inputs: the regenerated
  profile above contains no CR.
- A CR reaching a template, a golden or generated output now fails the golden tests. This was
  checked by converting one template to CRLF and rebuilding, which failed the bootstrap golden
  module of `nestjs-clean-architecture`.
- An existing clone keeps its CRLF working files until they are checked out again. With a clean
  working tree, `git rm -r --cached -q . && git reset --hard -q` rewrites them with LF;
  [CONTRIBUTING.md](../../CONTRIBUTING.md) records this.
- Comparisons that check generated content with substring or pattern assertions, and the
  `trim()`-based comparison in the Java entity integration test, keep their own handling; they are
  not byte comparisons against committed files.

## Validation

On a Windows checkout with `core.autocrlf=true`: lint, typecheck and build exit 0; `npm test` 75
files and 494 tests; `smoke` 1/1, `smoke:java-multimodule` 1/1, `smoke:nestjs` 3/3,
`smoke:auditing:nestjs` 7/7, `smoke:persistence:nestjs` 8/8, `smoke:container:nestjs` 14/14, and
`smoke:boundaries:nestjs` 13/13, all with byte-exact comparisons.
