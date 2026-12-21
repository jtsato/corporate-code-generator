# ADR-130: Java relationship transactions and locking

## Status

Accepted.

## Context

A child must never end up active under a deleted parent, even when the child is created or restored while the parent is deleted. A check followed by a write is not enough without a lock, and locks taken in different orders deadlock.

## Decision

- Every provider write is `@Transactional`. The first persistence access to a parent is a `PESSIMISTIC_WRITE` row lock (`select ... for update`). No `TransactionTemplate`, no global coordinator table.
- Lock order is static: by target table (then relationship), and within one table by ascending identifier through a single `findAllByIdForUpdate ... order by id` query, with the ids deduplicated. The `order by` is kept in the locking query because PostgreSQL locks rows in the order the query returns them.
- The assumed isolation level is READ COMMITTED. After the lock is acquired, the following statements see rows committed before them, which is what the child-existence check relies on.
- A missing or deleted parent is 404 on create, update, patch and the sub-resource. Restoring a child whose parent is deleted is 409 (`<child>.<relationship>-deleted`); a missing parent is 404.
- Deleting a parent is `@Transactional`, locks the parent first and then refuses (409, `<parent>.has-<children>`) when any inbound relationship has an active child. All inbound relationships are guarded. This is restrict-on-delete.
- No retry. A lock timeout or a deadlock is not translated and stays on the existing 500 path.
- Evidence: the generated `<Entity>GatewayProviderConcurrencyIT` runs, against PostgreSQL in a container and with no test transaction, 30 iterations of a create against the delete of its parent and of a restore against the delete of its parent. The only legal outcomes are created and refused delete, or refused write and deleted parent, and a SQL check asserts no active child under a deleted parent. The Testcontainers smoke reads the Failsafe report and requires the test to have run.

## Consequences

Concurrent writers on the same parent serialize briefly. Concurrent writers on one child are last-write-wins; optimistic locking and ETag are on the roadmap. Because retries are absent, a timeout is visible to the client. The concurrency test needs Docker and runs only where Docker exists (CI); it compiles everywhere.
