import { describe, expect, it } from "vitest";
import type { Attribute, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { selectVaryingFixtureAttributes } from "../src/rules/JavaFilterFixtureVariationRule.js";
import { createJavaFilteredPagingPersistenceTestModel } from "../src/transformers/createJavaFilteredPagingPersistenceTestModel.js";
import { createJavaPagingPersistenceTestModel } from "../src/transformers/createJavaPagingPersistenceTestModel.js";
import { createJavaPersistenceIntegrationTestModel } from "../src/transformers/createJavaPersistenceIntegrationTestModel.js";
import { createJavaPersistenceProviderTestModel } from "../src/transformers/createJavaPersistenceProviderTestModel.js";
import {
  createJavaQuerydslFilterPersistenceTestModel,
  selectDriverAttribute,
} from "../src/transformers/createJavaQuerydslFilterPersistenceTestModel.js";

const NAMESPACE = "io.example";
const attribute = (name: string, type: PrimitiveType, identifier = false): Attribute => ({
  name,
  type,
  required: true,
  ...(identifier ? { identifier: true } : {}),
});
const id = attribute("id", "uuid", true);
const entityOf = (attributes: readonly Attribute[], audited = false): Entity => ({
  name: "Item",
  attributes: [...attributes],
  ...(audited ? { audited: true } : {}),
});
const withoutIdentifier: Entity = { name: "Ghost", attributes: [attribute("text", "string")] };
const plain = entityOf([id, attribute("code", "string")]);
const audited = entityOf([id, attribute("code", "string")], true);

describe("selectDriverAttribute", () => {
  const driverOf = (entity: Entity) => selectDriverAttribute(entity, entity.attributes.find((a) => a.identifier)!).name;

  it.each(["decimal", "int32", "int64", "date", "datetime"] as const)("prefers a comparable %s attribute", (type) => {
    expect(driverOf(entityOf([id, attribute("code", "string"), attribute("rank", type)]))).toBe("rank");
  });

  it("never treats a comparable identifier as the comparable driver", () => {
    expect(driverOf(entityOf([attribute("key", "int64", true), attribute("code", "string")]))).toBe("code");
  });

  it("skips an attribute whose fixtures repeat", () => {
    expect(driverOf(entityOf([id, attribute("flag", "boolean"), attribute("code", "string")]))).toBe("code");
  });

  it("falls back to the identifier when no other attribute yields distinct values", () => {
    expect(driverOf(entityOf([id, attribute("flag", "boolean")]))).toBe("id");
  });
});

describe("selectVaryingFixtureAttributes", () => {
  it("ignores group members that are not attributes of the entity", () => {
    const driver = attribute("rank", "int32");
    const code = attribute("code", "string");
    const entity: Entity = { ...entityOf([id, driver, code]), uniqueGroups: [["missing", "code"]] };
    expect([...selectVaryingFixtureAttributes(entity, driver)]).toEqual([driver, code]);
  });
});

const factories = [
  ["Querydsl filter", createJavaQuerydslFilterPersistenceTestModel],
  ["filtered paging", createJavaFilteredPagingPersistenceTestModel],
  ["paging", createJavaPagingPersistenceTestModel],
  ["provider", createJavaPersistenceProviderTestModel],
] as const;

describe("Java persistence test models", () => {
  it.each(factories)("imports LocalDateTime in the %s test of an audited entity only", (_, create) => {
    expect(create(audited, NAMESPACE).imports).toContain("java.time.LocalDateTime");
    expect(create(plain, NAMESPACE).imports).not.toContain("java.time.LocalDateTime");
  });

  it.each([
    [
      "Querydsl filter",
      createJavaQuerydslFilterPersistenceTestModel,
      "Cannot generate the Querydsl filter persistence test for entity 'Ghost' because no identifier attribute was found.",
    ],
    [
      "filtered paging",
      createJavaFilteredPagingPersistenceTestModel,
      "Cannot generate filtered paging persistence test for 'Ghost' without an identifier.",
    ],
    [
      "paging",
      createJavaPagingPersistenceTestModel,
      "Cannot generate paging persistence test for entity 'Ghost' without an identifier.",
    ],
    [
      "provider",
      createJavaPersistenceProviderTestModel,
      "Cannot generate the persistence provider test for entity 'Ghost' without an identifier.",
    ],
  ] as const)("rejects an entity without identifier in the %s test", (_, create, message) => {
    expect(() => create(withoutIdentifier, NAMESPACE)).toThrow(new Error(message));
  });

  it("names the members the filtered paging template calls", () => {
    expect(createJavaFilteredPagingPersistenceTestModel(plain, NAMESPACE)).toMatchObject({
      identifierGetterName: "getId",
      filterExpressionType: "FilterExpression",
      identifiersMethodName: "identifiersOf",
    });
  });

  it("quotes date and datetime seed values in SQL and leaves numbers bare", () => {
    const entity = entityOf([id, attribute("day", "date"), attribute("moment", "datetime"), attribute("rank", "int32")]);
    const model = createJavaPersistenceProviderTestModel(entity, NAMESPACE);

    expect(model.persistenceEntityType).toBe("ItemEntity");
    const literals = Object.fromEntries(model.seededColumns.map((column) => [column.columnName, column.sqlLiteral]));
    expect(literals.day).toMatch(/^'\d{4}-\d{2}-\d{2}'$/);
    expect(literals.moment).toMatch(/^'\d{4}-\d{2}-\d{2}T[^"']+'$/);
    expect(literals.rank).toBe("42");
  });

  it("looks up the unknown identifier by constant name when the identifier is not declared first", () => {
    const entity = entityOf([attribute("code", "string"), id]);
    const model = createJavaPersistenceIntegrationTestModel(entity, NAMESPACE, "postgres:16", "test-profile");

    expect(model.unknownIdentifierField.accessorName).toBe("getId");
    expect(model.unknownIdentifierField.type).toBe("UUID");
  });
});
