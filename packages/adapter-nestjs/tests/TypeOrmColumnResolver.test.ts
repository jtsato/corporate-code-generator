import { describe, expect, it } from "vitest";
import type { PrimitiveType } from "@corporate-code-generator/core";
import { TypeOrmColumnResolver } from "../src/types/TypeOrmColumnResolver.js";

describe("TypeOrmColumnResolver", () => {
  const resolver = new TypeOrmColumnResolver();

  it.each<[PrimitiveType, readonly string[], boolean]>([
    ["string", [], false],
    ["uuid", [], false],
    ["boolean", [], false],
    ["date", [], false],
    ["datetime", [], false],
    ["int32", ["type: 'integer'"], false],
    ["int64", ["type: 'bigint'", "transformer: numericTransformer"], true],
    ["decimal", ["type: 'numeric'", "transformer: numericTransformer"], true],
  ])("resolves the required %s column", (type, options, usesNumericTransformer) => {
    expect(resolver.resolve(type, true)).toEqual({ options, usesNumericTransformer });
  });

  it.each<[PrimitiveType, readonly string[]]>([
    ["string", ["nullable: true"]],
    ["int32", ["type: 'integer'", "nullable: true"]],
    ["int64", ["type: 'bigint'", "nullable: true", "transformer: numericTransformer"]],
    ["decimal", ["type: 'numeric'", "nullable: true", "transformer: numericTransformer"]],
  ])("marks the optional %s column nullable before the transformer", (type, options) => {
    expect(resolver.resolve(type, false).options).toEqual(options);
  });
});
