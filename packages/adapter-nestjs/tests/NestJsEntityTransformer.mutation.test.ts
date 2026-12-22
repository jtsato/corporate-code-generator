import { describe, expect, it } from "vitest";

import type { ApplicationModel, Entity, PrimitiveType } from "@corporate-code-generator/core";

import { NestJsEntityTransformer } from "../src/transformers/NestJsEntityTransformer.js";

type Attribute = Entity["attributes"][number];

const transformer = new NestJsEntityTransformer();

function attribute(name: string, type: PrimitiveType, overrides: Partial<Attribute> = {}): Attribute {
  return { name, type, required: true, identifier: false, ...overrides };
}

const id = attribute("id", "uuid", { identifier: true });

function entity(attributes: readonly Attribute[], overrides: Partial<Entity> = {}): Entity {
  return { name: "Wallet", attributes, ...overrides } as Entity;
}

function missing(emptyStringClause = ""): string {
  return `if (value === undefined || value === null${emptyStringClause}) violations.push(new FieldViolation("value", "value is required"));`;
}

function invalid(typeCheck: string): string {
  return `if (value !== undefined && value !== null && (${typeCheck})) violations.push(new FieldViolation("value", "value has an invalid value"));`;
}

const EMPTY_STRING = ' || (typeof value === "string" && value.trim() === "")';
const INTEGER_CHECK = 'typeof value !== "number" || !Number.isSafeInteger(value)';
const DATE_CHECK = "!(value instanceof Date) || Number.isNaN(value.getTime())";
const FIRST_DATE = 'new Date("2025-01-01T00:00:00.000Z")';
const SECOND_DATE = 'new Date("2025-01-02T00:00:00.000Z")';
const INVALID_DATE = 'new Date("invalid")';

describe("NestJsEntityTransformer per-type rendered values", () => {
  it.each<[PrimitiveType, string, string, string, readonly string[]]>([
    ["string", '"sample"', '"updated"', "123 as never",
      [missing(EMPTY_STRING), invalid('typeof value !== "string"')]],
    ["uuid", '"00000000-0000-4000-8000-000000000001"', '"00000000-0000-4000-8000-000000000002"', "123 as never",
      [missing(EMPTY_STRING), invalid('typeof value !== "string" || !UUID_PATTERN.test(value)')]],
    ["boolean", "true", "false", "0 as never",
      [missing(), invalid('typeof value !== "boolean"')]],
    ["int32", "1", "2", "Number.NaN", [missing(), invalid(INTEGER_CHECK)]],
    ["int64", "1", "2", "Number.NaN", [missing(), invalid(INTEGER_CHECK)]],
    ["decimal", "1.5", "2.5", "Number.NaN",
      [missing(), invalid('typeof value !== "number" || !Number.isFinite(value)')]],
    ["date", FIRST_DATE, SECOND_DATE, INVALID_DATE, [missing(), invalid(DATE_CHECK)]],
    ["datetime", FIRST_DATE, SECOND_DATE, INVALID_DATE, [missing(), invalid(DATE_CHECK)]],
  ])("prepares the %s test values and validation statements", (type, testValue, alternate, invalidValue, statements) => {
    const property = transformer.transform(entity([id, attribute("value", type)])).properties[1];

    expect(property?.testValue).toBe(testValue);
    expect(property?.alternateTestValue).toBe(alternate);
    expect(property?.invalidTestValue).toBe(invalidValue);
    expect(property?.coreValidationStatements).toEqual(statements);
  });

  it("omits the required check for an optional attribute", () => {
    const model = transformer.transform(entity([id, attribute("value", "string", { required: false })]));

    expect(model.properties[1]?.coreValidationStatements).toEqual([invalid('typeof value !== "string"')]);
  });
});

describe("NestJsEntityTransformer uniqueness", () => {
  const code = attribute("code", "string");

  it("keeps only the known members of a unique group", () => {
    const model = transformer.transform(entity([id, code], { uniqueGroups: [["code", "unknown"]] }));

    expect(model.uniqueGroupChecks).toEqual([
      { attributes: [{ name: "code", type: "string", testValue: '"sample"', alternateTestValue: '"updated"' }] },
    ]);
    expect(model.hasUniqueAttributes).toBe(true);
  });

  it("drops a unique group without any known member", () => {
    const model = transformer.transform(entity([id, code], { uniqueGroups: [["unknown"]] }));

    expect(model.uniqueGroupChecks).toEqual([]);
    expect(model.hasUniqueAttributes).toBe(false);
  });

  it("reports uniqueness for a unique attribute without groups", () => {
    const model = transformer.transform(entity([id, attribute("code", "string", { unique: true })]));

    expect(model.uniqueGroupChecks).toEqual([]);
    expect(model.hasUniqueAttributes).toBe(true);
  });

  it("reports no uniqueness without unique attributes or groups", () => {
    expect(transformer.transform(entity([id, code])).hasUniqueAttributes).toBe(false);
  });
});

describe("NestJsEntityTransformer request validation imports", () => {
  it("imports IsNotEmpty when only some attributes are required", () => {
    const model = transformer.transform(entity([
      id,
      attribute("code", "string"),
      attribute("note", "string", { required: false }),
    ]));

    expect(model.requestValidationImports).toEqual(["IsNotEmpty", "IsString", "IsUUID"]);
    expect(model.updateRequestValidationImports).toEqual(["IsNotEmpty", "IsString"]);
  });

  it("omits IsNotEmpty from updates when every mutable attribute is optional", () => {
    const model = transformer.transform(entity([id, attribute("note", "string", { required: false })]));

    expect(model.requestValidationImports).toEqual(["IsNotEmpty", "IsString", "IsUUID"]);
    expect(model.updateRequestValidationImports).toEqual(["IsString"]);
  });

  it("sorts the patch imports regardless of attribute order", () => {
    const model = transformer.transform(entity([
      id,
      attribute("amount", "decimal"),
      attribute("code", "string"),
    ]));

    expect(model.patchRequestValidationImports).toEqual(["IsNumber", "IsOptional", "IsString"]);
  });

  it("imports nothing for updates when the identifier is the only attribute", () => {
    const model = transformer.transform(entity([id]));

    expect(model.updateRequestValidationImports).toEqual([]);
    expect(model.patchRequestValidationImports).toEqual([]);
  });
});

describe("NestJsEntityTransformer table and auditing metadata", () => {
  it("derives a snake_case table name and is not audited by default", () => {
    const model = transformer.transform(entity([id], { name: "OrderItem" }));

    expect(model.tableName).toBe("order_items");
    expect(model.audited).toBe(false);
  });

  it("reports audited entities when only one entity is audited", () => {
    const model = transformer.transformApplication({
      schemaVersion: "1.0",
      name: "wallet-service",
      entities: [entity([id], { audited: true }), entity([id], { name: "Ledger" })],
    } as ApplicationModel);

    expect(model.hasAuditedEntities).toBe(true);
  });
});
