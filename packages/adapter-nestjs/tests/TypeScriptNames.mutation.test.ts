import { describe, expect, it } from "vitest";

import { toSnakeCaseName } from "../src/naming/TypeScriptNames.js";

describe("toSnakeCaseName", () => {
  it("separates the words of a column name with an underscore", () => {
    expect(toSnakeCaseName("orderItem")).toBe("order_item");
  });
});
