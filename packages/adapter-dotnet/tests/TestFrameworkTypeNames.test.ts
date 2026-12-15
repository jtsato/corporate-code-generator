import { describe, expect, it } from "vitest";

import { TEST_FRAMEWORK_TYPE_NAMES } from "../src/naming/TestFrameworkTypeNames.js";

describe("TEST_FRAMEWORK_TYPE_NAMES", () => {
  it("holds the 51 types derived from the restored xunit.v3 packages", () => {
    expect(TEST_FRAMEWORK_TYPE_NAMES.size).toBe(51);
  });

  it("only names the Xunit namespace", () => {
    for (const [name, namespace] of TEST_FRAMEWORK_TYPE_NAMES) {
      expect(namespace, name).toBe("Xunit");
    }
  });

  it("is sorted ordinally by name", () => {
    const names = [...TEST_FRAMEWORK_TYPE_NAMES.keys()];

    expect(names).toEqual([...names].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)));
  });

  it.each(["Assert", "FactAttribute", "TheoryAttribute", "TestContext", "Record", "InlineDataAttribute"])(
    "lists %s",
    (name) => {
      expect(TEST_FRAMEWORK_TYPE_NAMES.has(name)).toBe(true);
    },
  );

  it("does not list a name xunit.v3 does not declare", () => {
    expect(TEST_FRAMEWORK_TYPE_NAMES.has("Wallet")).toBe(false);
  });
});
