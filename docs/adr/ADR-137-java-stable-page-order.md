# ADR-137: Stable page order in Java multi-module

## Status

Accepted. Milestone 6.52 implements it. It completes [ADR-038](ADR-038-paging-runtime-integration.md) (paging) and [ADR-041](ADR-041-rest-sorting-runtime-integration.md) (sorting).

## Context

`SpringDataPageRequestMapper` built the order of a page from the requested `sort` only. Without a `sort` the query had no `ORDER BY`. With one, records that tie on the sorted attribute had no order among themselves, and each page is a separate query, so a page could repeat a record of another page and drop one.

Reproduced on H2 in the generated `customer-order-service`, with 100 records, three distinct values in the sorted attribute and no write between two requests: active pages, deleted pages and the pages of one parent repeated 16 to 36 records and missed as many. Without a `sort` no record was repeated on H2, which reads in insertion order, but nothing in the query asks for that order.

.NET had the same defect until milestone 8.27 ([ADR-120](ADR-120-dotnet-relational-persistence.md#page-order)). The single-module profile generates no paging.

## Decision

**Every page ends its order with the identifier, ascending.** The mapper receives the name of the identifier property and adds it as the last key, whatever the direction of the requested `sort`. It adds nothing when the request already sorts by the identifier. This covers active, filtered, deleted and by-parent pages, which all use the mapper.

- The provider passes the name, which the adapter resolves from the model. The method without the name was removed, so no caller can leave it out.
- A missing name is a programming error (`NullPointerException`), not a validation message: no client can cause it.
- Composite identifiers need no rule, because the generator rejects them. Neither do nulls, because an identifier has none.

**Without a `sort`, the identifier is the only key.** This changes what clients see. An application on H2 returned the insertion order, and returns the order of the identifiers after it is regenerated; with random UUIDs, a new record is no longer the last one. No contract promised the previous order. .NET with `efcore` and NestJS with TypeORM do the same, and their in-memory options keep the insertion order.

A client that needs the creation order must sort by an attribute of the model that records it. The `createdAt` and `updatedAt` of an `audited` entity are not sortable in this profile: the allowlist has only the attributes and the parents of the entity, and any other name is a `400`.

**The database still decides two things.** No contract settles them, and this ADR only states them:

- **Text.** A `sort` on text follows the collation of the database. H2 compares character codes (`B` before `a`); PostgreSQL uses the collation of the database, so it may differ. .NET names a collation instead ([ADR-120](ADR-120-dotnet-relational-persistence.md#text-order)); doing it here needs SQL specific to each database and is a separate decision. The default order of a text identifier follows the same rule.
- **Nulls.** H2 puts them first in an ascending order; PostgreSQL documents them last. Records that tie on null are ordered by the identifier.

## Verification

- `<Entity>PagingPersistenceTests` saves the records from the last identifier to the first, walks every page and compares the exact identifiers, without a `sort` and with a `sort` on an attribute that has the same value in every record. Both tests fail on H2 with the previous mapper.
- The adapter chooses the tied attribute (`JavaTiedSortAttributeRule`): the first one that is not the identifier, not `unique` and in no `uniqueGroups`. An entity without one, such as `Wallet`, gets only the test without a `sort`.
- `SpringDataPageRequestMapperTests` covers the added key, its direction and position, and a request that already sorts by the identifier.

## Consequences

- A page walk repeats or misses nothing while the data does not change. Records created or deleted between two requests still shift the pages, as with any offset.
- The schema does not change. On H2 the default page reads the primary key index, and a `sort` on a unique attribute still uses its index.
- Nothing was run on PostgreSQL. The order is total there too, because no two identifiers are equal, but its query plans were not measured.

## Alternatives rejected

- **A fixed `id` property:** the name of the identifier is a choice of the model.
- **Adding the key in each provider:** three copies for each entity instead of one rule in the mapper.
- **Reading the identifier from the JPA metadata at run time:** the generator already knows it.
- **An insertion sequence column:** it changes the schema of every table, and this project generates no migrations.
