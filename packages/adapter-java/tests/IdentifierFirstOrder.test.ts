import { describe, expect, it } from "vitest";
import { identifierFirstIndexes, identifierFirstValues } from "../src/naming/IdentifierFirstOrder.js";

describe("IdentifierFirstOrder", () => {
  it("orders the identifier first and keeps the remaining attributes in declared order", () => {
    const attributes = [
      { name: "status", identifier: false },
      { name: "note", identifier: false },
      { name: "id", identifier: true },
      { name: "code", identifier: false },
    ];

    expect(identifierFirstIndexes(attributes)).toEqual([2, 0, 1, 3]);
    expect(identifierFirstValues(attributes, ["status", "note", "id", "code"])).toEqual([
      "id",
      "status",
      "note",
      "code",
    ]);
  });

  it("keeps declared order when no attribute is marked as identifier", () => {
    const attributes = [
      { name: "first", identifier: false },
      { name: "second" },
    ];

    expect(identifierFirstIndexes(attributes)).toEqual([0, 1]);
    expect(identifierFirstValues(attributes, ["a", "b"])).toEqual(["a", "b"]);
  });

  it("preserves trailing values that do not map to attributes", () => {
    const attributes = [
      { name: "label", identifier: false },
      { name: "id", identifier: true },
    ];

    expect(identifierFirstValues(attributes, ["label", "id", "relationship", "provided"])).toEqual([
      "id",
      "label",
      "relationship",
      "provided",
    ]);
  });
});
