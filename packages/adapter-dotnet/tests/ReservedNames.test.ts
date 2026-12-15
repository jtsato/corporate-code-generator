import { describe, expect, it } from "vitest";

import {
  GENERATED_TYPE_LOCATIONS,
  RECORD_MEMBER_NAMES,
  RESERVED_LAYOUT_SEGMENTS,
} from "../src/naming/ReservedNames.js";

describe("ReservedNames", () => {
  it("lists the namespace segments the generated layout owns", () => {
    expect(RESERVED_LAYOUT_SEGMENTS).toHaveLength(20);
    expect(RESERVED_LAYOUT_SEGMENTS).toEqual(expect.arrayContaining(["Core", "Commons", "Commands", "UseCases", "UnitTest"]));
  });

  it("lists the members every record declares or inherits", () => {
    expect(RECORD_MEMBER_NAMES).toHaveLength(9);
    expect(RECORD_MEMBER_NAMES).toEqual(expect.arrayContaining(["Equals", "ToString", "EqualityContract"]));
  });

  it("maps the generated types to the namespace that declares them", () => {
    expect([...GENERATED_TYPE_LOCATIONS]).toEqual([
      ["CoreException", "Core.Commons.Exceptions"],
      ["FieldViolation", "Core.Commons.Exceptions"],
      ["NotFoundException", "Core.Commons.Exceptions"],
      ["ValidationException", "Core.Commons.Exceptions"],
      ["SelfRegisteredExtensions", "UnitTest.Core"],
    ]);
  });
});
