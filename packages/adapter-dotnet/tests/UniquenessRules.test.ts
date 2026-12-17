import type { PrimitiveType } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";

import { conflictCondition, fieldsLiteral, isUniqueComparable, reportedFields } from "../src/rules/UniquenessRules.js";
import type { UniqueCheck, UniqueMember } from "../src/rules/UniquenessRules.js";

const member = (attribute: string, required: boolean): UniqueMember => ({
  attribute,
  property: attribute.charAt(0).toUpperCase() + attribute.slice(1),
  required,
});

describe("UniquenessRules", () => {
  it("compares every primitive type for equality", () => {
    const types: readonly PrimitiveType[] = ["string", "boolean", "int32", "int64", "decimal", "uuid", "date", "datetime"];

    for (const type of types) {
      expect(isUniqueComparable(type), type).toBe(true);
    }
  });

  it("builds the condition of a required member without a presence guard", () => {
    expect(conflictCondition([member("balance", true)])).toBe("others.Any(other => other.Balance == candidate.Balance)");
  });

  it("guards every optional member, so two absent values never conflict, and keeps the member order", () => {
    expect(conflictCondition([member("code", false), member("label", true), member("day", false)])).toBe(
      "candidate.Code is not null && candidate.Day is not null && others.Any(other => other.Code == candidate.Code && other.Label == candidate.Label && other.Day == candidate.Day)",
    );
  });

  it("writes the fields as C# string literals", () => {
    expect(fieldsLiteral(["id"])).toBe('"id"');
    expect(fieldsLiteral(["label", "day"])).toBe('"label", "day"');
    expect(fieldsLiteral([])).toBe("");
  });

  describe("reportedFields", () => {
    const checks: readonly UniqueCheck[] = [
      { members: [member("amount", true)] },
      { members: [member("label", true), member("day", false)] },
      { members: [member("day", false), member("amount", true)] },
    ];

    it("reports nothing when nothing matches", () => {
      expect(reportedFields("id", checks, new Set())).toEqual([]);
      expect(reportedFields("id", checks, new Set(["label"]))).toEqual([]);
    });

    it("reports the identifier first, then each matching check in declaration order, every field once", () => {
      expect(reportedFields("id", checks, new Set(["id", "amount", "label", "day"]))).toEqual([
        "id",
        "amount",
        "label",
        "day",
      ]);
    });

    it("reports a group only when every member matches", () => {
      expect(reportedFields("id", checks, new Set(["label", "day"]))).toEqual(["label", "day"]);
      expect(reportedFields("id", checks, new Set(["day", "amount"]))).toEqual(["amount", "day"]);
    });

    it("does not report the identifier when it does not match", () => {
      expect(reportedFields("id", checks, new Set(["amount"]))).toEqual(["amount"]);
    });
  });
});
