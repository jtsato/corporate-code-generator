import { describe, expect, it } from "vitest";

import { primitiveTypes, type PrimitiveType } from "@corporate-code-generator/core";

import { CSharpTypeResolver } from "../src/types/CSharpTypeResolver.js";

describe("CSharpTypeResolver", () => {
  it.each<[PrimitiveType, string]>([
    ["string", "string"],
    ["boolean", "bool"],
    ["int32", "int"],
    ["int64", "long"],
    ["decimal", "decimal"],
    ["uuid", "Guid"],
    ["date", "DateOnly"],
    ["datetime", "DateTimeOffset"],
  ])("maps %s to %s", (type, expected) => {
    expect(new CSharpTypeResolver().resolve(type)).toBe(expected);
  });

  it("maps every primitive type the model schema accepts", () => {
    const resolver = new CSharpTypeResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolve(type)).not.toBe("");
    }
  });

  it.each<[PrimitiveType, boolean]>([
    ["string", false],
    ["boolean", true],
    ["int32", true],
    ["int64", true],
    ["decimal", true],
    ["uuid", true],
    ["date", true],
    ["datetime", true],
  ])("reports %s as a value type: %s", (type, expected) => {
    expect(new CSharpTypeResolver().isValueType(type)).toBe(expected);
  });
});
