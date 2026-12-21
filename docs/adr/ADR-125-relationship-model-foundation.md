# ADR-125: Relationship model foundation

## Status

Accepted.

## Decision

Model schema 1.1 adds optional entity `plural` and `relationships`. A relationship has a name, target entity name, cardinality, optional required flag and optional onDelete policy. Only `many-to-one` and `restrict` are currently accepted semantically; `required` defaults to false and `onDelete` to `restrict`. Structural validation accepts other strings so semantic diagnostics identify the unsupported value and path. Name conflicts, missing or ambiguous targets, self-references and directed cycles are rejected before target resolution. The IR references the resolved target entity. Schema 1.0 remains unchanged.

Relationships are generated only by profiles that declare the `relationships.many-to-one` capability (ADR-131); every other profile and any partial module selection fails closed with `GEN001`, before producer invocation, rendering or writes. Empty relationship arrays carry no relationship intent. Model validation alone does not imply relationship generation support. Explicit plurals are supported as described by [ADR-126](ADR-126-shared-plural-naming.md).
