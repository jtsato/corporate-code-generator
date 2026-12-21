import { describe, expect, it } from "vitest";
import type { PrimitiveType } from "@corporate-code-generator/core";
import {
  openApiIdentifierSchemaAttributes,
  resolveOpenApiIdentifierSchema,
} from "../src/rules/JavaOpenApiIdentifierSchemaRule.js";

describe("resolveOpenApiIdentifierSchema", () => {
  it.each([
    ["uuid", "string", "uuid", 'type = "string", format = "uuid"'],
    ["string", "string", "", 'type = "string"'],
    ["int32", "integer", "int32", 'type = "integer", format = "int32"'],
    ["int64", "integer", "int64", 'type = "integer", format = "int64"'],
    ["boolean", "boolean", "", 'type = "boolean"'],
    ["decimal", "number", "", 'type = "number"'],
    ["date", "string", "date", 'type = "string", format = "date"'],
    ["datetime", "string", "date-time", 'type = "string", format = "date-time"'],
  ] as const)("maps %s", (primitive, type, format, attributes) => {
    expect(resolveOpenApiIdentifierSchema(primitive)).toEqual({ type, format });
    expect(openApiIdentifierSchemaAttributes(primitive)).toBe(attributes);
  });

  it("fails closed on an unknown type", () => {
    expect(() => resolveOpenApiIdentifierSchema("blob" as PrimitiveType)).toThrow("Unsupported OpenAPI identifier type 'blob'.");
  });
});
