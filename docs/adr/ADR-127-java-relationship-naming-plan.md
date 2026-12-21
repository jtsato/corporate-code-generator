# ADR-127: Java multimodule relationship naming plan

## Status

Accepted. Implemented for `java-spring-clean-multimodule`; see ADR-128 to ADR-132 for the artifacts, persistence, transactions, capability guard and sub-resource that use this plan.

## Context

A relationship produces names in several places at once: a Java property, a command field, a database column, a foreign-key constraint and a REST route. If each producer derives them on its own they drift, and two relationships can silently collide.

## Decision

Names are planned once, from the resolved semantic relationship, and every producer reads the plan:

- Java property: the relationship name. Command property: the name followed by `Id`. Column: snake case followed by `_id`. Foreign key: `fk_<child-table>_<column>`, scoped to the child table.
- Route: `<parent-collection>/{id}<child-collection>`; when one child has several relationships to the same parent, `<parent-collection>/{id}/relationships/<relationship-kebab><child-collection>`.
- The plan rejects equal normalized columns, properties, constraints and routes with `JAVA011`, and invalid or reserved SQL identifiers with `JAVA010`. Names longer than 63 ASCII characters are rejected, not truncated.
- A target without exactly one identifier is `JAVA012`; an identifier whose primitive type has no Java mapping is `JAVA013`. Both are reported at the relationship target path, before any producer runs.
- Attribute names are validated as emitted: generated accessors must not collide with `Object` members, with soft-delete members or with the audit members of an audited entity. Column names are checked against a PostgreSQL 17 and H2 2.x reserved-word snapshot (`SqlReservedNames.ts`) and the 63-character limit, for schema 1.1 models only. The snapshot is not a guarantee for other databases.

## Consequences

Collisions fail at validation with a model path instead of at compile time or in the database. A schema 1.0 model gets no persistence-only validation, so reserved words in 1.0 models remain a roadmap item. Renaming a relationship renames its column, constraint and route.
