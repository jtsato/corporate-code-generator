import { describe, expect, it } from "vitest";
import type { Entity } from "@corporate-code-generator/core";
import { createJavaPersistenceProviderTestModel } from "../src/transformers/createJavaPersistenceProviderTestModel.js";

const wallet = (audited: boolean): Entity => ({
  name: "Wallet",
  audited,
  attributes: [
    { name: "id", type: "uuid", required: true, identifier: true },
    { name: "balance", type: "decimal", required: true },
  ],
});

describe("createJavaPersistenceProviderTestModel auditing", () => {
  it("seeds the audit columns and builds LocalDateTime arguments for audited entities", () => {
    const model = createJavaPersistenceProviderTestModel(wallet(true), "io.example");

    expect(model.seededColumns.map((column) => column.columnName)).toEqual(["id", "balance", "created_at", "updated_at"]);
    expect(model.seededColumns.slice(2).map((column) => column.sqlLiteral)).toEqual(["'2026-01-15 10:30:00'", "'2026-01-15 10:31:00'"]);
    for (const list of [model.seededConstructorArguments, model.createdConstructorArguments, model.updatedConstructorArguments]) {
      expect(list.slice(-2)).toEqual(['LocalDateTime.parse("2026-01-15T10:30:00")', 'LocalDateTime.parse("2026-01-15T10:31:00")']);
    }
    expect(model.imports).toContain("java.time.LocalDateTime");
    expect(model.imports).not.toContain("java.time.OffsetDateTime");
  });

  it("leaves entities that are not audited without audit columns or time imports", () => {
    const model = createJavaPersistenceProviderTestModel(wallet(false), "io.example");

    expect(model.seededColumns.map((column) => column.columnName)).toEqual(["id", "balance"]);
    expect(model.imports).not.toContain("java.time.LocalDateTime");
  });
});
