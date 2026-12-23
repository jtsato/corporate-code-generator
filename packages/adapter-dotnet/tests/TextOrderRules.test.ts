import type { PrimitiveType } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";

import { orderExpression, ordersByCollation } from "../src/rules/TextOrderRules.js";

const OTHER_TYPES: readonly PrimitiveType[] = ["boolean", "int32", "int64", "decimal", "uuid", "date", "datetime"];

describe("order of text in a relational sort", () => {
  it("names the collation of a sort on text, with the type qualified from global::", () => {
    expect(ordersByCollation("string")).toBe(true);
    expect(orderExpression("string", "Title")).toBe("global::Microsoft.EntityFrameworkCore.EF.Functions.Collate(value.Title, collation)");
  });

  it.each(OTHER_TYPES)("orders %s by its value", (type) => {
    expect(ordersByCollation(type)).toBe(false);
    expect(orderExpression(type, "Total")).toBe("value.Total");
  });
});
