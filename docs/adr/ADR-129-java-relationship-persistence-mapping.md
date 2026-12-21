# ADR-129: Java relationship persistence mapping and fetch

## Status

Accepted.

## Context

A many-to-one mapping has well-known traps: eager fetching, cascades that delete shared parents, inverse collections that load unbounded children, and a lazy parent that is read before the lock that is meant to protect it.

## Decision

- Unidirectional `@ManyToOne(fetch = LAZY, optional = !required)` with `@JoinColumn(name, nullable = !required, foreignKey = @ForeignKey(name = "fk_<table>_<column>"))`. No `EAGER`, no inverse `@OneToMany`, no cascade of any kind. A parent is never deleted through a child, and a parent's children are read with a query.
- Reads fetch the parents through `@EntityGraph`, declared on the overridden `findById`, `findAll(Predicate)` and `findAll(Predicate, Pageable)`. The paths are transitive (`customer`, `customer.region`), so a read is one join and does not trigger a lazy load per row. Paged reads need no `JOIN FETCH`, so no in-memory pagination.
- Writes read the child with `findForWrite`, a plain query without an entity graph. A write must read the child first to learn its parents, and a parent loaded by that read would stay in the persistence context as a stale copy: the lock query that follows returns the managed instance without refreshing it, so the lock would protect a state the transaction never saw. `findForWrite` leaves the parents as uninitialised proxies, so the lock is the first read of the parent. This was found by running the generated race test on H2 and is covered by it.
- The Querydsl filter definition and the sort mapping gain `<relationship>Id`, mapped to the path `<relationship>.id`.
- Many-to-many is not generated. The planned mapping is a lazy `Set` with no `CascadeType.REMOVE`.
- Self-reference and cycles are rejected at validation. This is a temporary limitation: a category hierarchy (a category whose parent is a category) needs the lock order and fixture recursion to handle one table twice, and is on the roadmap.

## Consequences

Reads are predictable (one query, no lazy-load surprises), deletes never cascade, and the lock order rule in ADR-130 holds. A new relationship kind or a hierarchy needs its own decision rather than a flag on this mapping.
