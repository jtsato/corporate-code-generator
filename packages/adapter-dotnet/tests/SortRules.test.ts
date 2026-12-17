import type { PrimitiveType } from "@corporate-code-generator/core";
import { describe, expect, it } from "vitest";

import {
  CORE_SORT_FIELD_UNSUPPORTED,
  SORT_DIRECTION_ALIASES,
  SORT_DIRECTION_UNSUPPORTED,
  SORT_DIRECTIONS,
  SORT_FIELD,
  SORT_FIELD_UNSUPPORTED,
  SORT_FORMAT_INVALID,
  isSortable,
} from "../src/rules/SortRules.js";

describe("SortRules", () => {
  it("names the query key a sort violation is reported under", () => {
    expect(SORT_FIELD).toBe("sort");
  });

  it("maps exactly the lower-case aliases asc and desc to the two Core directions, in declaration order", () => {
    expect(SORT_DIRECTION_ALIASES).toEqual([
      { alias: "asc", direction: "Ascending" },
      { alias: "desc", direction: "Descending" },
    ]);
    expect(SORT_DIRECTIONS).toEqual(["Ascending", "Descending"]);
  });

  it("allows a sort on every primitive type", () => {
    const types: readonly PrimitiveType[] = [
      "string",
      "boolean",
      "int32",
      "int64",
      "decimal",
      "uuid",
      "date",
      "datetime",
    ];

    for (const type of types) {
      expect(isSortable(type), type).toBe(true);
    }
  });

  it("declares the keys and texts of the sort violations, none of which carries a value", () => {
    expect([
      CORE_SORT_FIELD_UNSUPPORTED,
      SORT_FORMAT_INVALID,
      SORT_FIELD_UNSUPPORTED,
      SORT_DIRECTION_UNSUPPORTED,
    ]).toEqual([
      { key: "common.sort.field.unsupported", message: "Unsupported sort field." },
      { key: "common.rest.sort.format.invalid", message: "Sort format is invalid." },
      { key: "common.rest.sort.field.unsupported", message: "Unsupported sort field." },
      { key: "common.rest.sort.direction.unsupported", message: "Unsupported sort direction." },
    ]);
  });
});
