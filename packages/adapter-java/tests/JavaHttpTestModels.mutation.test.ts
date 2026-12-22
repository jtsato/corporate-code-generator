import { describe, expect, it } from "vitest";
import type { Attribute, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { createJavaHttpCreateTestModel } from "../src/transformers/createJavaHttpCreateTestModel.js";
import { createJavaHttpDeleteTestModel } from "../src/transformers/createJavaHttpDeleteTestModel.js";
import { createJavaHttpFilterTestModel } from "../src/transformers/createJavaHttpFilterTestModel.js";
import { createJavaHttpPatchTestModel } from "../src/transformers/createJavaHttpPatchTestModel.js";
import { createJavaHttpUpdateTestModel } from "../src/transformers/createJavaHttpUpdateTestModel.js";

const NAMESPACE = "io.example";
const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };

/** Two attributes of the identifier type, one required and one optional value, audited. */
const account: Entity = {
  name: "Account",
  audited: true,
  attributes: [id, { name: "ownerId", type: "uuid", required: true }, { name: "note", type: "string", required: false }],
};
/** A single optional value attribute, not audited. */
const note: Entity = { name: "Note", attributes: [id, { name: "text", type: "string", required: false }] };
const withoutIdentifier: Entity = { name: "Ghost", attributes: [{ name: "text", type: "string", required: true }] };
const identifierOnly: Entity = { name: "Lonely", attributes: [id] };

const uuid = (suffix: number) => `11111111-1111-1111-1111-11111111111${suffix}`;
/** The Java string literal holding the given JSON object. */
const body = (fields: Record<string, unknown>) => JSON.stringify(JSON.stringify(fields));

const createdAt = 'LocalDateTime.parse("2026-01-15T10:30:00")';
const updatedAt = 'LocalDateTime.parse("2026-01-15T10:31:00")';
const accountArguments = ["ACCOUNT_ID", "ACCOUNT_OWNER_ID", "ACCOUNT_NOTE", createdAt, updatedAt];

const factories = [
  ["create", createJavaHttpCreateTestModel],
  ["update", createJavaHttpUpdateTestModel],
  ["patch", createJavaHttpPatchTestModel],
  ["delete", createJavaHttpDeleteTestModel],
] as const;

describe("Java HTTP test models: shared contract", () => {
  it.each(factories)("seeds the audited %s entity with both timestamps and imports LocalDateTime", (_, create) => {
    const model = create(account, NAMESPACE);
    expect(model.entityConstructorArguments).toEqual(accountArguments);
    expect(model.imports).toContain("java.time.LocalDateTime");

    const plain = create(note, NAMESPACE);
    expect(plain.entityConstructorArguments).toEqual(["NOTE_ID", "NOTE_TEXT"]);
    expect(plain.imports).not.toContain("java.time.LocalDateTime");
  });

  it.each([
    ["create", createJavaHttpCreateTestModel, "Cannot generate the HTTP create test for entity 'Ghost' without an identifier."],
    ["update", createJavaHttpUpdateTestModel, "Cannot generate the HTTP update test for entity 'Ghost' without an identifier."],
    ["patch", createJavaHttpPatchTestModel, "Cannot generate the HTTP PATCH test for entity 'Ghost' without an identifier."],
    ["delete", createJavaHttpDeleteTestModel, "Cannot generate the HTTP delete test for entity 'Ghost' without an identifier."],
    ["filter", createJavaHttpFilterTestModel, "Cannot generate the HTTP filter test for entity 'Ghost' because no identifier attribute was found."],
  ] as const)("rejects an entity without identifier in the %s test", (_, create, message) => {
    expect(() => create(withoutIdentifier, NAMESPACE)).toThrow(new Error(message));
  });

  it.each([
    ["create", createJavaHttpCreateTestModel, "HTTP create"],
    ["update", createJavaHttpUpdateTestModel, "HTTP update"],
    ["patch", createJavaHttpPatchTestModel, "HTTP PATCH"],
  ] as const)("rejects an identifier-only entity in the %s test", (_, create, label) => {
    expect(() => create(identifierOnly, NAMESPACE)).toThrow(
      new Error(`Cannot generate the ${label} test for entity 'Lonely' without a non-identifier attribute.`),
    );
  });

  it.each([
    ["update", createJavaHttpUpdateTestModel],
    ["patch", createJavaHttpPatchTestModel],
    ["delete", createJavaHttpDeleteTestModel],
  ] as const)("uses the next unused fixture for the missing identifier of the %s test", (_, create) => {
    expect(create(account, NAMESPACE).missingIdentifierExpression).toBe(`UUID.fromString("${uuid(3)}")`);
    expect(create(note, NAMESPACE).missingIdentifierExpression).toBe(`UUID.fromString("${uuid(2)}")`);
  });
});

describe("createJavaHttpCreateTestModel payloads", () => {
  it("builds every payload from distinct fixtures and nulls only the required value", () => {
    expect(createJavaHttpCreateTestModel(account, NAMESPACE)).toMatchObject({
      validPayloadExpression: body({ id: uuid(1), ownerId: uuid(2), note: "sample" }),
      duplicatePayloadExpression: body({ id: uuid(1), ownerId: uuid(3), note: "sample-2" }),
      uniqueReusePayloadExpression: body({ id: uuid(3), ownerId: uuid(2), note: "sample" }),
      nullIdentifierPayloadExpression: body({ id: null, ownerId: uuid(2), note: "sample" }),
      hasRequiredValueScenario: true,
      nullValuePayloadExpression: body({ id: uuid(1), ownerId: null, note: "sample" }),
      hasUniqueAttribute: false,
    });
  });

  it("has no null-value scenario when every value attribute is optional", () => {
    const model = createJavaHttpCreateTestModel(note, NAMESPACE);
    expect(model.hasRequiredValueScenario).toBe(false);
    expect(model.nullValuePayloadExpression).toBe(JSON.stringify("{}"));
  });

  it("detects uniqueness declared only through a composite group", () => {
    const grouped: Entity = { ...account, uniqueGroups: [["ownerId", "note"]] };
    expect(createJavaHttpCreateTestModel(grouped, NAMESPACE).hasUniqueAttribute).toBe(true);
  });
});

describe("createJavaHttpUpdateTestModel payloads", () => {
  it("leaves the identifier out and omits only the required value", () => {
    const model = createJavaHttpUpdateTestModel(account, NAMESPACE);
    expect(model.validUpdatePayloadExpression).toBe(body({ ownerId: uuid(3), note: "sample-2" }));
    expect(model.missingValuePayloadExpression).toBe(body({ note: "sample-2" }));
    expect(model.hasRequiredValueScenario).toBe(true);
    expect(model.fixtures.map((fixture) => fixture.accessorName)).toEqual(["getId", "getOwnerId", "getNote"]);
    expect(model.updatedFixtures.map((fixture) => fixture.accessorName)).toEqual(["getOwnerId", "getNote"]);
  });

  it("has no missing-value scenario when every value attribute is optional", () => {
    const model = createJavaHttpUpdateTestModel(note, NAMESPACE);
    expect(model.hasRequiredValueScenario).toBe(false);
    expect(model.missingValuePayloadExpression).toBe(JSON.stringify("{}"));
  });
});

describe("createJavaHttpPatchTestModel payloads", () => {
  it("nulls the required and the optional attribute separately and omits the first one", () => {
    const model = createJavaHttpPatchTestModel(account, NAMESPACE);
    expect(model).toMatchObject({
      validPatchPayloadExpression: body({ ownerId: uuid(3), note: "sample-2" }),
      requiredNullPayloadExpression: body({ ownerId: null, note: "sample-2" }),
      hasRequiredNullScenario: true,
      optionalNullPayloadExpression: body({ ownerId: uuid(3), note: null }),
      hasOptionalNullScenario: true,
      omittedPayloadExpression: body({ note: "sample-2" }),
      omittedFieldName: "ownerId",
      omittedAccessorName: "getOwnerId",
      omittedExpectedConstantName: "ACCOUNT_OWNER_ID",
      hasOmittedFieldScenario: true,
    });
    expect(model.fixtures.map((fixture) => fixture.accessorName)).toEqual(["getId", "getOwnerId", "getNote"]);
    expect(model.updatedFixtures.map((fixture) => fixture.accessorName)).toEqual(["getOwnerId", "getNote"]);
  });

  it("falls back to empty payloads when an entity has no required or omittable attribute", () => {
    expect(createJavaHttpPatchTestModel(note, NAMESPACE)).toMatchObject({
      requiredNullPayloadExpression: JSON.stringify("{}"),
      hasRequiredNullScenario: false,
      optionalNullPayloadExpression: body({ text: null }),
      omittedPayloadExpression: JSON.stringify("{}"),
      omittedFieldName: "field",
      omittedAccessorName: "getField",
      omittedExpectedConstantName: "null",
      hasOmittedFieldScenario: false,
    });
  });

  it("has no optional-null scenario when every value attribute is required", () => {
    const strict: Entity = { name: "Strict", attributes: [id, { name: "code", type: "string", required: true }] };
    const model = createJavaHttpPatchTestModel(strict, NAMESPACE);
    expect(model.hasOptionalNullScenario).toBe(false);
    expect(model.optionalNullPayloadExpression).toBe(JSON.stringify("{}"));
  });
});

describe("createJavaHttpFilterTestModel", () => {
  const identifiedBy = (type: PrimitiveType, audited = false): Entity => ({
    name: "Item",
    ...(audited ? { audited: true } : {}),
    attributes: [{ name: "key", type, required: true, identifier: true }, { name: "label", type: "string", required: true }],
  });

  it.each([
    ["uuid", 'UUID.fromString(node.get("key").asText())'],
    ["string", 'node.get("key").asText()'],
    ["int32", 'node.get("key").asInt()'],
    ["int64", 'node.get("key").asLong()'],
    ["decimal", 'new BigDecimal(node.get("key").asText())'],
    ["boolean", 'node.get("key").asBoolean()'],
    ["date", 'LocalDate.parse(node.get("key").asText())'],
    ["datetime", 'OffsetDateTime.parse(node.get("key").asText())'],
  ] as const)("reads a %s identifier back from the response", (type, expression) => {
    expect(createJavaHttpFilterTestModel(identifiedBy(type), NAMESPACE).identifierFromJsonExpression).toBe(expression);
  });

  it("appends the audit timestamps to the seeded records of an audited entity only", () => {
    const audited = createJavaHttpFilterTestModel(identifiedBy("uuid", true), NAMESPACE);
    expect(audited.imports).toContain("java.time.LocalDateTime");
    expect(audited.records[0]!.constructorArguments.slice(-2)).toEqual([createdAt, updatedAt]);

    const plain = createJavaHttpFilterTestModel(identifiedBy("uuid"), NAMESPACE);
    expect(plain.imports).not.toContain("java.time.LocalDateTime");
    expect(plain.records[0]!.constructorArguments).toEqual(["ITEM_KEY1", '"sample"']);
  });

  it("expects no ordering from a rejected request", () => {
    const rejected = createJavaHttpFilterTestModel(identifiedBy("uuid"), NAMESPACE).scenarios.filter(
      (scenario) => scenario.expectedStatusCode === 400,
    );
    expect(rejected.length).toBeGreaterThan(0);
    expect(rejected.map((scenario) => scenario.expectedOrdered)).toEqual(rejected.map(() => false));
  });
});
