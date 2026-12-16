import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * The filter contract of the generated Core and web API (ADR-107). The wire form
 * is `filter=<field>:<operator>[:<value>]`, repeatable and ANDed; the operator
 * is one of the aliases below, which the web API maps to Core's FilterOperator.
 */

/** The members of the generated Core `FilterOperator` enum, in declaration order. */
export const FILTER_OPERATORS = [
  "Equal",
  "NotEqual",
  "GreaterThan",
  "GreaterThanOrEqual",
  "LessThan",
  "LessThanOrEqual",
  "Contains",
  "StartsWith",
  "EndsWith",
  "In",
  "IsNull",
  "IsNotNull",
] as const;

export type FilterOperatorName = (typeof FILTER_OPERATORS)[number];

export interface FilterOperatorAlias {
  readonly alias: string;
  readonly operator: FilterOperatorName;
}

/** The lower-case aliases, in the order the first disallowed one is picked from. */
export const FILTER_OPERATOR_ALIASES: readonly FilterOperatorAlias[] = [
  { alias: "eq", operator: "Equal" },
  { alias: "ne", operator: "NotEqual" },
  { alias: "gt", operator: "GreaterThan" },
  { alias: "gte", operator: "GreaterThanOrEqual" },
  { alias: "lt", operator: "LessThan" },
  { alias: "lte", operator: "LessThanOrEqual" },
  { alias: "contains", operator: "Contains" },
  { alias: "starts", operator: "StartsWith" },
  { alias: "ends", operator: "EndsWith" },
  { alias: "in", operator: "In" },
  { alias: "isnull", operator: "IsNull" },
  { alias: "notnull", operator: "IsNotNull" },
];

/** The members of the generated web API `FilterValueKind` enum, in declaration order. */
export const FILTER_VALUE_KINDS = [
  "String",
  "Boolean",
  "Int32",
  "Int64",
  "Decimal",
  "Uuid",
  "Date",
  "DateTime",
] as const;

export type FilterValueKindName = (typeof FILTER_VALUE_KINDS)[number];

const PRESENCE_OPERATORS: readonly FilterOperatorName[] = ["Equal", "NotEqual", "In", "IsNull", "IsNotNull"];

const ORDERING_OPERATORS: readonly FilterOperatorName[] = [
  "GreaterThan",
  "GreaterThanOrEqual",
  "LessThan",
  "LessThanOrEqual",
];

const TEXT_OPERATORS: readonly FilterOperatorName[] = ["Contains", "StartsWith", "EndsWith"];

/**
 * The operators a filter on an attribute of this type allows. Every type allows
 * the presence operators; text adds the text operators, the ordered types (the
 * numbers, the date and the date time) add the ordering operators, and boolean
 * and uuid add neither.
 */
export function allowedOperators(type: PrimitiveType): readonly FilterOperatorName[] {
  const allowed = new Set<FilterOperatorName>(PRESENCE_OPERATORS);

  switch (type) {
    case "string":
      TEXT_OPERATORS.forEach((operator) => allowed.add(operator));
      break;

    case "boolean":
    case "uuid":
      break;

    case "int32":
    case "int64":
    case "decimal":
    case "date":
    case "datetime":
      ORDERING_OPERATORS.forEach((operator) => allowed.add(operator));
      break;
  }

  return FILTER_OPERATORS.filter((operator) => allowed.has(operator));
}

/** The kind of value the web API parses the filter text of an attribute of this type into. */
export function filterValueKind(type: PrimitiveType): FilterValueKindName {
  switch (type) {
    case "string":
      return "String";

    case "boolean":
      return "Boolean";

    case "int32":
      return "Int32";

    case "int64":
      return "Int64";

    case "decimal":
      return "Decimal";

    case "uuid":
      return "Uuid";

    case "date":
      return "Date";

    case "datetime":
      return "DateTime";
  }
}

/**
 * The first alias, in table order, that a filter on an attribute of this type
 * does not allow: `gt` for the types without ordering, `contains` for the ordered
 * types. The generated tests use it to provoke the not-allowed rejection.
 */
export function disallowedOperatorAlias(type: PrimitiveType): string {
  const allowed = allowedOperators(type);
  const disallowed = FILTER_OPERATOR_ALIASES.find(({ operator }) => !allowed.includes(operator));

  // Every type disallows at least one operator, so the lookup cannot fail.
  return (disallowed as FilterOperatorAlias).alias;
}

/**
 * Message keys and default texts of the filter failures. The Core one is
 * defense in depth for callers other than REST; the REST ones are reported by
 * the web API's FilterParser before a request reaches Core. None of them
 * contains a value from the request.
 */
export const CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY = "common.filter.field.unsupported";

export const CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE = "Unsupported filter field.";

export interface FilterMessage {
  readonly key: string;
  readonly message: string;
}

export const FILTER_FORMAT_INVALID: FilterMessage = {
  key: "common.rest.filter.format.invalid",
  message: "Filter format is invalid.",
};

export const FILTER_FIELD_UNSUPPORTED: FilterMessage = {
  key: "common.rest.filter.field.unsupported",
  message: "Unsupported filter field.",
};

export const FILTER_OPERATOR_UNSUPPORTED: FilterMessage = {
  key: "common.rest.filter.operator.unsupported",
  message: "Unsupported filter operator.",
};

export const FILTER_OPERATOR_NOT_ALLOWED: FilterMessage = {
  key: "common.rest.filter.operator.not-allowed",
  message: "Filter operator is not allowed for this field.",
};

export const FILTER_VALUE_REQUIRED: FilterMessage = {
  key: "common.rest.filter.value.required",
  message: "Filter value is required.",
};

export const FILTER_VALUE_NOT_ALLOWED: FilterMessage = {
  key: "common.rest.filter.value.not-allowed",
  message: "Filter value is not allowed for this operator.",
};

export const FILTER_VALUE_INVALID: FilterMessage = {
  key: "common.rest.filter.value.invalid",
  message: "Filter value is invalid.",
};
