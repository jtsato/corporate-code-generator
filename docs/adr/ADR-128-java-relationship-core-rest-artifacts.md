# ADR-128: Java relationship Core and REST artifacts

## Status

Accepted.

## Context

A child entity must carry its parents through the domain, the commands, the REST contract and the generated tests without exposing persistence types or the parent's whole state.

## Decision

- The domain entity references the parent domain object. Commands and REST requests carry only the parent identifier (`<relationship>Id`). REST responses carry only that identifier, never a nested parent.
- Gateways expose command-based `createWithRelationships`, `updateWithRelationships` and `patchWithRelationships`. The plain `create` and `update` delegate to them. Audited entities with parents do not take a clock in their interactors: the provider stamps the timestamps in the same transaction as the parent locks.
- Create, update and PATCH commands use identifier-first ordering: the identifier, then the other attributes in declared order, then the relationship identifiers; PATCH interleaves each value with its presence flag. Domain constructors and JSON keep declared attribute order. Every producer and test that builds a command uses this one order.
- PATCH keeps a parent when its field is absent, removes an optional parent when it is JSON null, and rejects null on a required parent with 400 (`<domain>.<relationship>Id.required`). The request carries the presence flag and the interactor forwards the command unchanged.
- Generated tests use fixtures that are type-correct for every supported identifier type, build parents recursively, and fail closed when required relationships form a cycle. Identifier-rejection tests depend on the identifier type (string identifiers cannot fail path parsing).
- A javac harness renders the real Core and REST artifacts, compiles them against stubs and runs the generated non-controller tests. It proves behavior of the artifacts, not Spring binding or persistence; those are proven by the generated Maven reactor.

## Consequences

The ordering and presence rules are fixed across producers, so one change touches the plan, not each template. Responses stay small, and a client reads a parent through its own endpoint. The harness skips the sub-resource controller, which needs the real Spring and OpenAPI APIs and is compiled by the reactor smoke.
