import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * The order of text in the relational repository (ADR-120, "Text order"). A
 * database sorts text by its own collation, so a sort on text names the one that
 * compares character codes. Only the sort does: equality, uniqueness and the
 * identifier as the last key of a page do not depend on it.
 */

/** The repository member that holds the name of the collation, which depends on the database provider. */
const COLLATION_MEMBER = "collation";

/** Whether the order of values of this type depends on a collation. */
export function ordersByCollation(type: PrimitiveType): boolean {
  return type === "string";
}

/**
 * What a sort on the property orders by, as a C# expression over `value`. The
 * type is qualified from `global::` because a namespace segment of the model may
 * be named `EF` (ADR-136).
 */
export function orderExpression(type: PrimitiveType, property: string): string {
  return ordersByCollation(type)
    ? `global::Microsoft.EntityFrameworkCore.EF.Functions.Collate(value.${property}, ${COLLATION_MEMBER})`
    : `value.${property}`;
}

/** What the README of a relational application whose model has text says about its order. */
export const TEXT_ORDER_NOTE =
  "A sort on text follows the character codes (`COLLATE \"C\"`), so `B` comes before `a`, whatever the collation of the database. No index is generated for it: a table that needs one for a required attribute can have `CREATE INDEX ON <table> (\"<Attribute>\" COLLATE \"C\", \"<Identifier>\")`.";
