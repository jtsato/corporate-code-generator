# ADR-126: Shared plural naming

## Status

Accepted.

## Decision

Entity plural names are determined by the Core, independent of technology. Schema 1.1 may supply an explicit complete `plural`; absent that, the last ASCII word is pluralized deterministically. The built-in irregulars are person/people, child/children, man/men, woman/women and mouse/mice. A consonant followed by y becomes ies; s, x, z, ch and sh take es; other words take s. Case follows the final word, including all-uppercase words. Override other irregular forms explicitly. Adapters derive the plural from the original semantic entity name before converting it into language names, kebab-case routes and plural snake_case tables. The .NET adapter rejects DbSet names that conflict with the generated context type or inherited members used by generated EF Core code. Relationships remain unsupported for generation.

## SQL keyword validation

The adapter snapshots use the PostgreSQL 17 reserved table-name list from [Appendix C](https://www.postgresql.org/docs/17/sql-keywords-appendix.html). Java additionally considers H2 2.x keywords, including context- and mode-sensitive keywords, from [H2 Advanced](https://h2database.com/html/advanced.html#keywords). These snapshots do not cover other database products or future versions. Schema 1.1 table names are checked against the relevant adapter snapshot; schema 1.0 is not subject to this new reserved-word check. Java simple has no persistence table and does not apply this database check. The Java multimodule check includes both database lists; NestJS and .NET use the PostgreSQL list. A successful check is not a guarantee for other databases or future versions.

## Java multimodule filter generation

REST filter definitions and their generated tests are derived from each entity's attributes and supported operators, rather than assuming wallet-specific fields. Generated paging tests use comparison operators only for comparable types and use membership and equality for other supported types. OpenAPI smoke tests check the actual identifier and mutable attributes. This corrects pre-existing wallet-specific generation assumptions exposed by the acronym/string native regression.

## Compatibility and migration

This deliberately changes generation for schema 1.0 too: collection routes, use-case names, filenames and namespaces may change, and Java multi-module tables change from singular to plural; EF Core tables are explicitly named using plural snake_case. Existing generated databases are not migrated. Before adopting the new generator, inventory generated routes, clients, table and constraint names, back up data, arrange database-specific schema migrations and coordinate clients/deployments. Review ORM mappings and constraints on the actual database; do not assume regeneration migrates data. The generator does not execute migrations.
