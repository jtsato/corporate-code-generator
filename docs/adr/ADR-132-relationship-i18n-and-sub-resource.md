# ADR-132: Relationship messages and sub-resource

## Status

Accepted.

## Context

A parent's children are a natural read, and the new conflicts need messages in both supported locales.

## Decision

- Sub-resource: `GET <parent-collection>/{id}/<child-collection>`, as planned in ADR-127, one controller per relationship. It is composed in Core, not in the gateway: the interactor resolves the parent through the parent's find-by-id use case (404 if missing or deleted), then calls the child's find-by-filter-page use case with `<relationship>Id EQUALS <id>` combined with the caller's filter as an AND group, so the caller's filter cannot widen the parent condition. Filter, page and sort parameters are those of the child list.
- The foreign key is filterable inside Core and infra but is not exposed in the REST filter definition. Exposing it is on the roadmap.
- Messages: `messages.properties` and `messages_pt_BR.properties` keep the existing static wallet entries and append derived entries (not-found, already-exists, `<relationship>Id` required, has-children, deleted-parent) only for models that declare relationships, so other models are unchanged. Portuguese sentences are structural and keep the type names, because an entity name cannot be translated.

## Consequences

No gateway method exists for the sub-resource, and the Core use cases stay the single place that applies the rule. The wallet special case in the message catalog remains until the catalog is generalized (roadmap). Portuguese text for relationship models is readable but not idiomatic.
