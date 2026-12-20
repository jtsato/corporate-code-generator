import { describe, expect, it } from "vitest";

import { displayValue, isSafeResourceId } from "../src/index.js";

describe("isSafeResourceId", () => {
  it.each([
    "java-spring-clean", "a", "A1", "x_y", "a.b", "v1.2.3", "9lives", "profile-a_b",
  ])("should accept %s", (id) => {
    expect(isSafeResourceId(id)).toBe(true);
  });

  it.each([
    "", ".", "..", "../x", "a/b", "a\\b", "x.", "x..", ".x", "-x", "_x", "a b", "a:b",
    "C:", "a\u0000b", "a\nb", "é", `${"a".repeat(5000)}/b`,
  ])("should reject %j", (id) => {
    expect(isSafeResourceId(id)).toBe(false);
  });
});

describe("displayValue", () => {
  it("should quote a short value unchanged", () => {
    expect(displayValue("wallet-service")).toBe("'wallet-service'");
  });

  it("should escape control characters", () => {
    expect(displayValue("a\u001b[31m\nb")).toBe("'a\\u001b[31m\\nb'");
  });

  it("should keep a value of exactly the limit and truncate beyond it", () => {
    expect(displayValue("a".repeat(48))).toBe(`'${"a".repeat(48)}'`);
    expect(displayValue("a".repeat(49))).toBe(`'${"a".repeat(48)}...'`);
    expect(displayValue("a".repeat(5000))).toBe(`'${"a".repeat(48)}...'`);
  });

  it("should honour a custom limit", () => {
    expect(displayValue("abcdef", 3)).toBe("'abc...'");
  });
});
