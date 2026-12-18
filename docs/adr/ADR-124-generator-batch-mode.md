# ADR-124 — Generator Batch Mode

## Status

Accepted — generator performance follow-up to ADR-098; no new milestone.

## Context

ADR-098 reduced cold CLI startup cost, but every `generate` invocation still
starts a new Node process and imports the generator module graph. Repeated
generations can amortize that cost. The existing CLI prints human-readable
plans and errors, so a persistent transport needs its own response framing.

## Decision

`codegen batch` reads newline-delimited JSON from stdin. Each nonblank line is
`{"id":"request-id","args":["generate","<model>","--profile","<profile-id>",...]}`.
The `args` array uses exactly the existing `generate` command syntax; other
commands, including nested `batch`, are rejected. Relative paths use the
process working directory, as they do in the one-shot CLI.

Requests execute serially. Each produces exactly one JSON line on stdout, in
input order. A success returns `id`, `ok: true`, ordered `operations` containing
only `{kind,targetPath}`, and `summary` with `operations` and `create` counts.
A failure returns `id`, `ok: false`, and `errors` formatted by the existing CLI
formatter. Malformed JSON or an invalid id uses `id: null`. Blank lines are
ignored. Generated file content is never included in a protocol response.
Batch mode uses an explicit response sink and does not redirect global console
output.

Both CLI modes invoke the same generation method. Each request loads its model,
profile and pack afresh and creates a new template engine; only the process and
imported modules remain resident. A complete, validated File Plan precedes any
write. Physical generation uses the existing `NodeFileWriter` preflight and
create-only behavior, including its existing limits around partial writes
after a mutation-time failure. Batch mode does not add caching, overwrite,
rollback or concurrency.

On stdin EOF, the active request completes and the process exits `0` if every
request succeeded, otherwise `1`. When Node delivers SIGINT/SIGTERM to the
batch handler, it stops intake, allows the active response to flush, then
exits with code `130`/`143`. Transport failures exit nonzero. The one-shot text
and exit contract remains unchanged.

## Verification

The batch benchmark compares the real stdin/stdout protocol with cold CLI
processes for the same Java multi-module dry-run: one untimed warm-up and 15
timed requests in each mode. It is informational, not a CI timing gate. Tests
cover framing, malformed and failed requests followed by success, dry-run
read-only behavior, EOF, create collisions, and byte-identical output with the
one-shot CLI. Generated templates, models, goldens and artifact counts do not
change.

Two 15-request measurements on the same machine: cold/batch median
`219.4/27.9 ms` (`7.87×`) and `218.4/28.4 ms` (`7.70×`). Both miss the proposed
`≥8×` aspirational target, so no `10×` claim is made. Signal handling was tested
with an injected emitter during response flushing; OS-level delivery was not
exercised locally.

An independent QA run measured cold/batch medians of `230.5/34.5 ms` (`6.68x`).
The spread across runs reinforces that this benchmark is informational and
does not establish a fixed speedup for every machine or workload.
