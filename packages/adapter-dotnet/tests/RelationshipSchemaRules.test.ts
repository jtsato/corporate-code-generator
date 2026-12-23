import { describe, expect, it } from "vitest";

import { foreignKeySteps, type ForeignKeyColumn } from "../src/rules/RelationshipSchemaRules.js";

const KEY: ForeignKeyColumn = {
  table: "orders",
  tableKey: "Id",
  column: "CustomerId",
  type: "Guid",
  required: true,
  parentTable: "customers",
  parentKey: "Code",
};

describe("foreignKeySteps", () => {
  it("adds the column, finds the rows to correct, and only then the index and the constraint", () => {
    expect(foreignKeySteps(KEY)).toEqual([
      "-- orders.CustomerId -> customers",
      'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "CustomerId" uuid;',
      '-- Fill "CustomerId" for the existing rows.',
      "-- Rows without their parent. Correct them until the query returns nothing.",
      'SELECT child."Id" FROM "orders" AS child',
      '  WHERE child."CustomerId" IS NOT NULL',
      '  AND NOT EXISTS (SELECT 1 FROM "customers" AS parent WHERE parent."Code" = child."CustomerId");',
      "-- Active rows of a deleted parent, which no constraint finds. Correct them too.",
      'SELECT child."Id" FROM "orders" AS child',
      '  JOIN "customers" AS parent ON parent."Code" = child."CustomerId"',
      '  WHERE child."DeletedAt" IS NULL AND parent."DeletedAt" IS NOT NULL;',
      'ALTER TABLE "orders" ALTER COLUMN "CustomerId" SET NOT NULL;',
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS "IX_orders_CustomerId" ON "orders" ("CustomerId");',
      'ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_customers_CustomerId" FOREIGN KEY ("CustomerId")',
      '  REFERENCES "customers" ("Code") ON DELETE RESTRICT NOT VALID;',
      'ALTER TABLE "orders" VALIDATE CONSTRAINT "FK_orders_customers_CustomerId";',
    ]);
  });

  it("lets an optional foreign key stay empty", () => {
    const steps = foreignKeySteps({ ...KEY, required: false });

    expect(steps[2]).toBe('-- Fill "CustomerId" for the existing rows that have one.');
    expect(steps.join("\n")).not.toContain("SET NOT NULL");
    expect(steps).toHaveLength(foreignKeySteps(KEY).length - 1);
  });

  it.each([
    ["Guid", "uuid"],
    ["string", "text"],
    ["int", "integer"],
    ["long", "bigint"],
    ["decimal", "numeric"],
    ["bool", "boolean"],
    ["DateOnly", "date"],
    ["DateTimeOffset", "timestamp with time zone"],
  ])("gives a %s the column type %s", (type, column) => {
    expect(foreignKeySteps({ ...KEY, type })[1]).toBe(`ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "CustomerId" ${column};`);
  });

  it("rejects a type no identifier has", () => {
    expect(() => foreignKeySteps({ ...KEY, type: "byte[]" })).toThrow("The C# type 'byte[]' has no PostgreSQL column type.");
  });
});
