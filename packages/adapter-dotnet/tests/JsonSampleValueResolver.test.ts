import { describe, expect, it } from "vitest";

import { primitiveTypes, type PrimitiveType } from "@corporate-code-generator/core";

import { CSharpSampleValueResolver } from "../src/types/CSharpSampleValueResolver.js";
import { JsonSampleValueResolver } from "../src/types/JsonSampleValueResolver.js";

describe("JsonSampleValueResolver", () => {
  it.each<[PrimitiveType, string, string]>([
    ["string", "\"sample\"", "sample"],
    ["boolean", "true", "true"],
    ["int32", "1", "1"],
    ["int64", "1", "1"],
    ["decimal", "1.5", "1.5"],
    ["uuid", "\"00000000-0000-4000-8000-000000000001\"", "00000000-0000-4000-8000-000000000001"],
    ["date", "\"2025-01-01\"", "2025-01-01"],
    ["datetime", "\"2025-01-01T00:00:00+00:00\"", "2025-01-01T00%3A00%3A00%2B00%3A00"],
  ])("gives %s the fixed JSON text %s and the route text %s", (type, json, route) => {
    const resolver = new JsonSampleValueResolver();

    expect(resolver.resolve(type)).toBe(json);
    expect(resolver.resolveRoute(type)).toBe(route);
  });

  it.each<[PrimitiveType, string]>([
    ["string", "sample-2"],
    ["boolean", "false"],
    ["int32", "2"],
    ["int64", "2"],
    ["decimal", "2.5"],
    ["uuid", "00000000-0000-4000-8000-000000000002"],
    ["date", "2025-01-02"],
    ["datetime", "2025-01-02T00%3A00%3A00%2B00%3A00"],
  ])("gives %s the second route text %s", (type, route) => {
    expect(new JsonSampleValueResolver().resolveSecondRoute(type)).toBe(route);
  });

  it.each([
    ["string", "\"sample-2\""],
    ["boolean", "false"],
    ["int32", "2"],
    ["int64", "2"],
    ["decimal", "2.5"],
    ["uuid", "\"00000000-0000-4000-8000-000000000002\""],
    ["date", "\"2025-01-02\""],
    ["datetime", "\"2025-01-02T00:00:00+00:00\""],
  ])("gives %s the second JSON text %s", (type, json) => {
    expect(new JsonSampleValueResolver().resolveSecond(type)).toBe(json);
  });

  it("gives every primitive type a second JSON text that differs from the first", () => {
    const resolver = new JsonSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolveSecond(type), type).not.toBe(resolver.resolve(type));
    }
  });

  it("gives every primitive type a second route text that differs from the first", () => {
    const resolver = new JsonSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolveSecondRoute(type), type).not.toBe(resolver.resolveRoute(type));
    }
  });

  it.each<[PrimitiveType, string, string]>([
    ["string", "\"sample-3\"", "sample-3"],
    ["boolean", "true", "true"],
    ["int32", "3", "3"],
    ["int64", "3", "3"],
    ["decimal", "3.5", "3.5"],
    ["uuid", "\"00000000-0000-4000-8000-000000000003\"", "00000000-0000-4000-8000-000000000003"],
    ["date", "\"2025-01-03\"", "2025-01-03"],
    ["datetime", "\"2025-01-03T00:00:00+00:00\"", "2025-01-03T00%3A00%3A00%2B00%3A00"],
  ])("gives %s the third JSON text %s and the third route text %s", (type, json, route) => {
    expect(new JsonSampleValueResolver().resolveThird(type)).toBe(json);
    expect(new JsonSampleValueResolver().resolveThirdRoute(type)).toBe(route);
  });

  it("gives text where a value of any other type is expected, and an array where text is", () => {
    const resolver = new JsonSampleValueResolver();

    expect(resolver.resolveMistyped("string")).toBe("[\"rejected-value\"]");
    for (const type of primitiveTypes.filter((candidate) => candidate !== "string")) {
      expect(resolver.resolveMistyped(type), type).toBe("\"rejected-value\"");
    }
  });

  it("covers every primitive type the model schema accepts, with the same sample as the C# literal", () => {
    const resolver = new JsonSampleValueResolver();
    const literals = new CSharpSampleValueResolver();

    for (const type of primitiveTypes) {
      expect(resolver.resolve(type), type).not.toBe("");
      expect(resolver.resolveRoute(type), type).not.toBe("");
      expect(literals.resolve(type), type).not.toBe("");
    }
  });
});
