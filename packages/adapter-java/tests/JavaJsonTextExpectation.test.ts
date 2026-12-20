import { describe, expect, it } from "vitest";
import { resolveJavaJsonTextExpectation } from "../src/fixtures/JavaJsonTextExpectation.js";

describe("resolveJavaJsonTextExpectation", () => {
  it.each(["String", "Boolean", "Integer", "Long", "BigDecimal", "UUID"])(
    "compares non-temporal %s fixtures with String.valueOf",
    (javaType) => {
      expect(resolveJavaJsonTextExpectation(javaType, "FIXTURE_VALUE")).toEqual({
        comparisonExpression: "String.valueOf(FIXTURE_VALUE)",
      });
    },
  );

  it.each([
    ["LocalDate", "DateTimeFormatter.ISO_LOCAL_DATE.format(FIXTURE_VALUE)"],
    ["LocalDateTime", "DateTimeFormatter.ISO_LOCAL_DATE_TIME.format(FIXTURE_VALUE)"],
    ["OffsetDateTime", "DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(FIXTURE_VALUE)"],
  ] as const)("formats %s fixtures with the ISO formatter that matches Jackson text", (javaType, comparisonExpression) => {
    expect(resolveJavaJsonTextExpectation(javaType, "FIXTURE_VALUE")).toEqual({
      comparisonExpression,
      import: "java.time.format.DateTimeFormatter",
    });
  });
});
