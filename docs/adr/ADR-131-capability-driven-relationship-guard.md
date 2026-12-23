# ADR-131: Capability-driven relationship guard

## Status

Accepted. Supersedes the blanket rejection described in ADR-125.

## Context

ADR-125 rejected every model that declares relationships, for every profile. Once one profile generates them, the guard must say which profile and which module selection are able to.

## Decision

- A profile may declare capabilities: `capabilities: [{ id, modules: [...] }]`. The loader validates the paths and rejects unknown modules. The capability for many-to-one relationships is `relationships.many-to-one`.
- The planner derives the capabilities a model needs and requires, for each, that the profile declares it and that every module listed for it is selected. Otherwise generation fails with `GEN001` naming the entity and the missing modules, before any producer runs, any template renders or any file is written.
- `java-spring-clean-multimodule` declares the capability for `core`, `entrypoints-rest`, `infra-database` and `configuration`, and `dotnet-clean-architecture`, since milestone 8.26, for `core`, `infra-persistence`, `web-api` and `bootstrap`. `java-spring-clean` and `nestjs-clean-architecture` declare nothing and keep rejecting relationships, as does any selection without all the modules listed. In .NET `bootstrap` requires the other three, so `--module bootstrap` alone is enough. A partial selection would produce a project that does not compile, or whose rules nothing starts.

## Consequences

A new profile enables relationships by declaring the capability and shipping the modules. Models without relationships are unaffected: their generated output is byte-identical. Other cardinalities need their own capability ids.
