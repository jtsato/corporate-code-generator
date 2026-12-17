import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * The sort contract of the generated Core and web API (ADR-111). The wire form is
 * `sort=<field>:<direction>`, repeatable; the request order is the precedence and
 * the direction is mandatory. Core owns the `SortDirection` and `SortOrder`
 * values; the web API only parses text into them.
 */

/** The query key, and the prefix of the field a sort violation is reported under (`sort[i]`). */
export const SORT_FIELD = "sort";

/** A direction alias and the generated Core `SortDirection` member it stands for. */
export interface SortDirectionAlias {
  readonly alias: string;
  readonly direction: string;
}

/** The directions in declaration order of the generated `SortDirection` enum. */
export const SORT_DIRECTION_ALIASES: readonly SortDirectionAlias[] = [
  { alias: "asc", direction: "Ascending" },
  { alias: "desc", direction: "Descending" },
];

/** The members of the generated `SortDirection` enum, in declaration order. */
export const SORT_DIRECTIONS: readonly string[] = SORT_DIRECTION_ALIASES.map(({ direction }) => direction);

/**
 * Whether a sort on an attribute of this type is allowed. Every primitive type
 * has a total order in the generated in-memory repository (text ordinally,
 * boolean false before true, the others by value or instant). The switch is
 * exhaustive so a new primitive type must decide.
 */
export function isSortable(type: PrimitiveType): boolean {
  switch (type) {
    case "string":
    case "boolean":
    case "int32":
    case "int64":
    case "decimal":
    case "uuid":
    case "date":
    case "datetime":
      return true;
  }
}

export interface SortMessage {
  readonly key: string;
  readonly message: string;
}

/** What Core reports (`sort[i]`) for a sort on a field the entity does not have: defense in depth for non-REST callers. */
export const CORE_SORT_FIELD_UNSUPPORTED: SortMessage = {
  key: "common.sort.field.unsupported",
  message: "Unsupported sort field.",
};

export const SORT_FORMAT_INVALID: SortMessage = {
  key: "common.rest.sort.format.invalid",
  message: "Sort format is invalid.",
};

export const SORT_FIELD_UNSUPPORTED: SortMessage = {
  key: "common.rest.sort.field.unsupported",
  message: "Unsupported sort field.",
};

export const SORT_DIRECTION_UNSUPPORTED: SortMessage = {
  key: "common.rest.sort.direction.unsupported",
  message: "Unsupported sort direction.",
};
