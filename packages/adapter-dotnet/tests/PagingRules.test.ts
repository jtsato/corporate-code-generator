import { describe, expect, it } from "vitest";

import {
  DEFAULT_PAGE,
  DEFAULT_SIZE,
  MAX_SIZE,
  PAGE_FIELD,
  PAGE_INVALID_DEFAULT_MESSAGE,
  PAGE_INVALID_MESSAGE_KEY,
  SIZE_FIELD,
  SIZE_INVALID_DEFAULT_MESSAGE,
  SIZE_INVALID_MESSAGE_KEY,
  SIZE_TOO_LARGE_DEFAULT_MESSAGE,
  SIZE_TOO_LARGE_MESSAGE_KEY,
} from "../src/rules/PagingRules.js";

describe("PagingRules", () => {
  it("declares the zero-based default page, the default size and the maximum size", () => {
    expect([DEFAULT_PAGE, DEFAULT_SIZE, MAX_SIZE]).toEqual([0, 20, 100]);
  });

  it("names the query keys a violation is reported under", () => {
    expect([PAGE_FIELD, SIZE_FIELD]).toEqual(["page", "size"]);
  });

  it("declares the keys and texts of the three paging violations, none of which carries a value", () => {
    expect([
      PAGE_INVALID_MESSAGE_KEY,
      PAGE_INVALID_DEFAULT_MESSAGE,
      SIZE_INVALID_MESSAGE_KEY,
      SIZE_INVALID_DEFAULT_MESSAGE,
      SIZE_TOO_LARGE_MESSAGE_KEY,
      SIZE_TOO_LARGE_DEFAULT_MESSAGE,
    ]).toEqual([
      "common.paging.page.invalid",
      "Page index must be greater than or equal to zero.",
      "common.paging.size.invalid",
      "Page size must be greater than zero.",
      "common.paging.size.too-large",
      "Page size must be less than or equal to 100.",
    ]);
  });
});
