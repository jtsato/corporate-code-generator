import { describe, expect, it } from "vitest";

import { primitiveTypes, type PrimitiveType } from "@corporate-code-generator/core";

import { CSharpSampleValueResolver } from "../src/types/CSharpSampleValueResolver.js";

describe("CSharpSampleValueResolver", () => {
  it.each<[PrimitiveType, string]>([
    ["string", "\"sample\""],
    ["boolean", "true"],
    ["int32", "1"],
    ["int64", "1L"],
    ["decimal", "1.5m"],
    ["uuid", "new Guid(\"00000000-0000-4000-8000-000000000001\")"],
    ["date", "new DateOnly(2025, 1, 1)"],
    ["datetime", "new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero)"],
  ])("gives %s the fixed literal %s", (type, expected) => {
    expect(new CSharpSampleValueResolver().resolve(type)).toBe(expected);
  });

  it("covers every primitive type the model schema accepts", () => {
    const resolver = new CSharpSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolve(type)).not.toBe("");
    }
  });
});
