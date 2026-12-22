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

  it.each<[PrimitiveType, string]>([
    ["string", "\"sample-2\""],
    ["boolean", "false"],
    ["int32", "2"],
    ["int64", "2L"],
    ["decimal", "2.5m"],
    ["uuid", "new Guid(\"00000000-0000-4000-8000-000000000002\")"],
    ["date", "new DateOnly(2025, 1, 2)"],
    ["datetime", "new DateTimeOffset(2025, 1, 2, 0, 0, 0, TimeSpan.Zero)"],
  ])("gives %s the second fixed literal %s", (type, expected) => {
    expect(new CSharpSampleValueResolver().resolveSecond(type)).toBe(expected);
  });

  it("gives every primitive type a second literal that differs from the first", () => {
    const resolver = new CSharpSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolveSecond(type), type).not.toBe(resolver.resolve(type));
    }
  });

  it.each<[PrimitiveType, string]>([
    ["string", "\"sample-3\""],
    ["boolean", "true"],
    ["int32", "3"],
    ["int64", "3L"],
    ["decimal", "3.5m"],
    ["uuid", "new Guid(\"00000000-0000-4000-8000-000000000003\")"],
    ["date", "new DateOnly(2025, 1, 3)"],
    ["datetime", "new DateTimeOffset(2025, 1, 3, 0, 0, 0, TimeSpan.Zero)"],
  ])("gives %s the third fixed literal %s", (type, expected) => {
    expect(new CSharpSampleValueResolver().resolveThird(type)).toBe(expected);
  });

  it("covers every primitive type the model schema accepts", () => {
    const resolver = new CSharpSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolve(type)).not.toBe("");
    }
  });
});
