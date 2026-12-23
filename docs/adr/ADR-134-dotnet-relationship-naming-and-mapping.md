# ADR-134: .NET relationship naming and mapping

## Status

Accepted. Milestone 8.22 implements the naming plan and its validation, and milestone 8.23 the Core and Web API contract. The parent checks are milestone 8.24 for `memory`, and with the EF Core mapping milestone 8.25 for `efcore` ([ADR-135](ADR-135-dotnet-relationship-rules.md)). Milestone 8.26 declares the capability `relationships.many-to-one` in `dotnet-clean-architecture`; before it, every relationship model was rejected with `GEN001` ([ADR-131](ADR-131-capability-driven-relationship-guard.md)).

## Context

[ADR-127](ADR-127-java-relationship-naming-plan.md) plans the names of a relationship once for the Java multi-module Golden Path. The .NET Golden Path needs the same guarantee, with the same REST contract, but its persistence names follow EF Core: only tables are named explicitly ([ADR-126](ADR-126-shared-plural-naming.md)), and columns, keys, indexes and constraints take the EF Core convention names ([ADR-120](ADR-120-dotnet-relational-persistence.md)).

## Decision

- **One plan.** `planRelationshipNames` (`naming/RelationshipNames.ts`) derives every name of a relationship; the transformer and the producers read the plan and derive nothing.
- **Foreign key only.** The Core record, the commands and the persistence record hold the parent's identifier, never the parent. EF Core maps it without a navigation property, with restrict on delete. The REST contract exposes only the identifier, so a parent object would add reads that nothing uses.

| Name | Rule | `customer` on `Order` |
| --- | --- | --- |
| C# property | words of the name in Pascal case, then `Id` | `CustomerId` |
| JSON field | the property with a lower case first letter | `customerId` |
| Column | the property name | `CustomerId` |
| Foreign key and index | EF Core convention, not set by the generator | `FK_orders_customers_CustomerId`, `IX_orders_CustomerId` |
| Route | as ADR-127 | `/customers/{id}/orders` |
| Operation | `Get<Child>PageBy<Relationship>` | `GetOrderPageByCustomer` |
| Core types | the operation name with `Query`, `QueryValidator` and `UseCase` (and its interface) | `GetOrderPageByCustomerUseCase` |

- **Words, not characters.** `ship_to` becomes `ShipToId` and `shipToId`, because the JSON field and the route must equal Java. Attribute names keep their existing rule (only the first letter changes).
- **The column differs from Java on purpose.** Java writes `customer_id`. Every other .NET column is spelled like its property (`"Total"`, `"DeletedAt"`), so `customer_id` would be the only snake case column of its table (decision of 2026-12-22). The database schema is not part of the contract the Golden Paths share.
- **No explicit constraint name and no length check.** EF Core shortens a convention name to the provider's limit and keeps shortened names distinct. Measured with EF Core 10.0.16 and Npgsql 10.0.0, with 63-character table names and two 68-character foreign keys that share their first 63 characters: every constraint, index and column in the PostgreSQL script has exactly 63 characters and is unique, and SQLite creates the schema. A length error would reject models that work.

### Contract

- **The foreign key is one more member**, after the attributes. The Core record, commands, validators, persistence record, mapper, requests and responses follow from the templates that render attributes. The tombstone, the REST filter, the REST sort and uniqueness receive the attributes alone, as in Java ([ADR-128](ADR-128-java-relationship-core-rest-artifacts.md)).
- **Its required message uses the JSON name** (`customerId is required.`), as Java does; attributes keep their property name.
- **The Core page query and the repositories accept a filter on the foreign key**, because the sub-resource needs it; the presenter rejects it from REST for active and deleted pages.
- **The sub-resource is composed in Core.** `Get<Child>PageBy<Relationship>UseCase` validates the identifier, the page and the size (400), reads the parent through its get-by-id use case (404 when missing or deleted) and calls the page use case of the child. The parent condition goes last, so `filter[i]` keeps the position the caller gave it.
- **The parent's own presenter parses the identifier in the path**, so its errors equal those of `GET /<parents>/{id}`.
- **Generated HTTP tests store every ancestor first**, as the parent checks require. The two samples of every other relationship are swapped, so a test notices two foreign keys mixed up.

With `memory`, every write checks its parent ([ADR-135](ADR-135-dotnet-relationship-rules.md)). With `efcore` it does so since milestone 8.25, with row locks, and the `DbContext` declares the foreign key and its index. No migration is generated ([ADR-120](ADR-120-dotnet-relational-persistence.md#schema-management)), so the generated README has the SQL for an existing database, one block per foreign key: add the column, find the rows without a parent and the active rows of a deleted one, then the index and the constraint, added unchecked and validated afterwards. On an empty database it was compared with the schema EF Core creates, for every identifier type, and gives the same columns, indexes and constraints. The SQL writes the full convention names: PostgreSQL cuts a name above 63 bytes, while EF Core shortens it in its own way, so such an index or constraint gets another name than in a new database.

The REST behaviour equals Java ([ADR-132](ADR-132-relationship-i18n-and-sub-resource.md)) except where the .NET contract already differed:

| Case | Java | .NET |
| --- | --- | --- |
| Malformed foreign key in a JSON body | 400 without fields | 400 naming the field |
| Malformed parent identifier in the path | field `id` | the JSON name of the parent's identifier |
| Invalid filter or sort | field `filter` or `sort` | field `filter[i]` or `sort[i]` |
| `pt-BR` text | `customerId é obrigatório.` | `O campo customerId é obrigatório.` |
| Sort by the foreign key inside Core | accepted | rejected; not visible over REST |
| Blank text as a required foreign key | present: only `null` is missing | missing, as every required text |

### Rejected models

Each issue names the path `entities[i].relationships[j].name`. Core has already rejected unknown targets, self-references and cycles ([ADR-125](ADR-125-relationship-model-foundation.md)); a target without exactly one identifier is `DOTNET009` or `DOTNET010` at the target.

| Code | Case |
| --- | --- |
| `DOTNET011` | the relationship name is not a C# name |
| `DOTNET012` | the foreign key property is the record's own type name |
| `DOTNET014` | the property, or its PATCH presence flag `<Property>Provided`, is already generated by an attribute or an earlier relationship |
| `DOTNET019`, `DOTNET020` | a Core type of the relationship is a root namespace segment, or a type of an imported framework namespace |
| `DOTNET023` (new) | the column differs from another column only in letter case, or the operation name is already derived |

Names that conflict only because the model has relationships, whatever the relationship is called, are listed in [ADR-135](ADR-135-dotnet-relationship-rules.md#rejected-names) and, for the types of the entity at the other end, in [ADR-136](ADR-136-dotnet-compilable-names.md).

Columns are compared as generated, ignoring letter case: SQLite rejects `Customerid` next to `CustomerId` ("duplicate column name") and System.Text.Json rejects the two JSON names. Attribute `customer_id` next to relationship `customer` is accepted, although Java rejects it, because the generated names differ everywhere: property and column `Customer_id` and `CustomerId`, JSON `customer_id` and `customerId`.

## Consequences

- Equal routes and equal constraint names need no check of their own: they can only follow from an equal column or from an entity collision that `DOTNET022` reports.
- Renaming a relationship renames its column, route and operation, as in Java.
- A model can be valid for one Golden Path and rejected by the other, because their columns differ.
- `DatabaseNames.ts` is now the only place that spells a table name; generated output is unchanged.

## Alternatives rejected

- **`customer_id` with an explicit `fk_orders_customer_id`**: equal to Java, but inconsistent inside every generated .NET table.
- **A navigation property or a parent object in Core**: no generated code reads it, and a loaded parent can be stale under the lock ([ADR-129](ADR-129-java-relationship-persistence-mapping.md) records that trap).
- **Comparing columns in snake case**: rejects models that generate correct code.
