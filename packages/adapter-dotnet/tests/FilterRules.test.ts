import { primitiveTypes } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";

import {
  CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
  CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
  FILTER_FIELD_UNSUPPORTED,
  FILTER_FORMAT_INVALID,
  FILTER_OPERATOR_ALIASES,
  FILTER_OPERATOR_NOT_ALLOWED,
  FILTER_OPERATOR_UNSUPPORTED,
  FILTER_OPERATORS,
  FILTER_VALUE_INVALID,
  FILTER_VALUE_KINDS,
  FILTER_VALUE_NOT_ALLOWED,
  FILTER_VALUE_REQUIRED,
  allowedOperators,
  disallowedOperatorAlias,
  filterValueKind,
} from "../src/rules/FilterRules.js";

describe("FilterRules", () => {
  it("declares the operators in the order of the generated enum", () => {
    expect(FILTER_OPERATORS).toEqual([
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
    ]);
  });

  it("maps every lower-case alias to exactly one operator, and every operator has an alias", () => {
    expect(FILTER_OPERATOR_ALIASES).toEqual([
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
    ]);
    expect(FILTER_OPERATOR_ALIASES.map(({ operator }) => operator)).toEqual(FILTER_OPERATORS);
  });

  it("declares the value kinds in the order of the generated enum", () => {
    expect(FILTER_VALUE_KINDS).toEqual(["String", "Boolean", "Int32", "Int64", "Decimal", "Uuid", "Date", "DateTime"]);
  });

  it.each([
    ["string", ["Equal", "NotEqual", "Contains", "StartsWith", "EndsWith", "In", "IsNull", "IsNotNull"]],
    ["boolean", ["Equal", "NotEqual", "In", "IsNull", "IsNotNull"]],
    ["uuid", ["Equal", "NotEqual", "In", "IsNull", "IsNotNull"]],
    ["int32", ["Equal", "NotEqual", "GreaterThan", "GreaterThanOrEqual", "LessThan", "LessThanOrEqual", "In", "IsNull", "IsNotNull"]],
    ["int64", ["Equal", "NotEqual", "GreaterThan", "GreaterThanOrEqual", "LessThan", "LessThanOrEqual", "In", "IsNull", "IsNotNull"]],
    ["decimal", ["Equal", "NotEqual", "GreaterThan", "GreaterThanOrEqual", "LessThan", "LessThanOrEqual", "In", "IsNull", "IsNotNull"]],
    ["date", ["Equal", "NotEqual", "GreaterThan", "GreaterThanOrEqual", "LessThan", "LessThanOrEqual", "In", "IsNull", "IsNotNull"]],
    ["datetime", ["Equal", "NotEqual", "GreaterThan", "GreaterThanOrEqual", "LessThan", "LessThanOrEqual", "In", "IsNull", "IsNotNull"]],
  ] as const)("allows the operators %s supports, in enum order", (type, expected) => {
    expect(allowedOperators(type)).toEqual(expected);
  });

  it.each([
    ["string", "String"],
    ["boolean", "Boolean"],
    ["int32", "Int32"],
    ["int64", "Int64"],
    ["decimal", "Decimal"],
    ["uuid", "Uuid"],
    ["date", "Date"],
    ["datetime", "DateTime"],
  ] as const)("parses the filter text of a %s attribute as the %s kind", (type, kind) => {
    expect(filterValueKind(type)).toBe(kind);
  });

  it.each([
    ["string", "gt"],
    ["boolean", "gt"],
    ["uuid", "gt"],
    ["int32", "contains"],
    ["int64", "contains"],
    ["decimal", "contains"],
    ["date", "contains"],
    ["datetime", "contains"],
  ] as const)("picks the first disallowed alias of a %s attribute: %s", (type, alias) => {
    expect(disallowedOperatorAlias(type)).toBe(alias);
  });

  it("covers every primitive type", () => {
    for (const type of primitiveTypes) {
      expect(allowedOperators(type).length, type).toBeGreaterThan(0);
      expect(FILTER_VALUE_KINDS).toContain(filterValueKind(type));
      expect(allowedOperators(type), type).not.toContain(
        FILTER_OPERATOR_ALIASES.find(({ alias }) => alias === disallowedOperatorAlias(type))?.operator,
      );
    }
  });

  it("declares the keys and texts of the filter failures, none of which carries a value", () => {
    expect([
      CORE_FILTER_FIELD_UNSUPPORTED_MESSAGE_KEY,
      CORE_FILTER_FIELD_UNSUPPORTED_DEFAULT_MESSAGE,
      FILTER_FORMAT_INVALID,
      FILTER_FIELD_UNSUPPORTED,
      FILTER_OPERATOR_UNSUPPORTED,
      FILTER_OPERATOR_NOT_ALLOWED,
      FILTER_VALUE_REQUIRED,
      FILTER_VALUE_NOT_ALLOWED,
      FILTER_VALUE_INVALID,
    ]).toEqual([
      "common.filter.field.unsupported",
      "Unsupported filter field.",
      { key: "common.rest.filter.format.invalid", message: "Filter format is invalid." },
      { key: "common.rest.filter.field.unsupported", message: "Unsupported filter field." },
      { key: "common.rest.filter.operator.unsupported", message: "Unsupported filter operator." },
      { key: "common.rest.filter.operator.not-allowed", message: "Filter operator is not allowed for this field." },
      { key: "common.rest.filter.value.required", message: "Filter value is required." },
      { key: "common.rest.filter.value.not-allowed", message: "Filter value is not allowed for this operator." },
      { key: "common.rest.filter.value.invalid", message: "Filter value is invalid." },
    ]);
  });
});
