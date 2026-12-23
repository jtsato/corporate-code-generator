import { describe, expect, it } from "vitest";

import { EF_CORE_NAMESPACE, EF_CORE_TYPE_NAMES } from "../src/naming/EfCoreTypeNames.js";

describe("EF_CORE_TYPE_NAMES", () => {
  it("holds the 111 types derived from the restored EF Core packages", () => {
    expect(EF_CORE_NAMESPACE).toBe("Microsoft.EntityFrameworkCore");
    expect(EF_CORE_TYPE_NAMES.size).toBe(111);
  });

  it("is sorted ordinally", () => {
    const names = [...EF_CORE_TYPE_NAMES];

    expect(names).toEqual([...names].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)));
  });

  it.each(["DbContext", "DbContextOptions", "DbUpdateException", "DeleteBehavior", "ModelBuilder", "RelationalDatabaseFacadeExtensions"])(
    "lists %s",
    (name) => {
      expect(EF_CORE_TYPE_NAMES.has(name)).toBe(true);
    },
  );

  it("lists neither a generic type nor a type of another namespace", () => {
    expect(["DbSet", "EntityTypeBuilder", "Order"].filter((name) => EF_CORE_TYPE_NAMES.has(name))).toEqual([]);
  });
});
