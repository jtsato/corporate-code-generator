import { describe, expect, it } from "vitest";
import { primitiveTypes } from "@corporate-code-generator/core";
import { resolveIdentifierRejectionFixture } from "../src/fixtures/IdentifierRejectionFixture.js";

describe("resolveIdentifierRejectionFixture", () => {
  it("rejects string identifiers through JSON contract violations rather than path parsing", () => {
    expect(resolveIdentifierRejectionFixture("string")).toEqual({
      requiresParsing: false,
      invalidJsonLiteral: "[]",
      invalidPathLiteral: "",
    });
  });

  it("uses a type-inappropriate parse value for every non-string identifier type", () => {
    const expected: Record<Exclude<(typeof primitiveTypes)[number], "string">, string> = {
      boolean: "not-a-boolean",
      int32: "not-a-number",
      int64: "not-a-number",
      decimal: "not-a-decimal",
      uuid: "not-a-uuid",
      date: "not-a-date",
      datetime: "not-a-datetime",
    };

    expect(primitiveTypes.filter((type) => type !== "string").sort()).toEqual(Object.keys(expected).sort());
    for (const [type, invalidPathLiteral] of Object.entries(expected)) {
      expect(resolveIdentifierRejectionFixture(type as keyof typeof expected)).toEqual({
        requiresParsing: true,
        invalidJsonLiteral: JSON.stringify(invalidPathLiteral),
        invalidPathLiteral,
      });
    }
  });
});
