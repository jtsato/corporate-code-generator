import { describe, expect, it } from "vitest";
import type { ApplicationModel, Attribute, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { JavaModelValidationError, type JavaModelValidationIssue } from "../src/validation/JavaModelValidationError.js";
import { JavaModelValidator } from "../src/validation/JavaModelValidator.js";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";

const identifier = (type: PrimitiveType = "uuid"): Attribute => ({ name: "id", type, required: true, identifier: true });
const text = (name: string): Attribute => ({ name, type: "string", required: true });
const applicationOf = (entities: Entity[], schemaVersion = "1.1"): ApplicationModel => ({
  schemaVersion,
  name: "shop",
  namespace: "io.example",
  entities,
});
const item = (name: string, plural?: string): Entity => ({
  name,
  ...(plural === undefined ? {} : { plural }),
  attributes: [identifier()],
});

function issuesOf(application: ApplicationModel, persistence: boolean): readonly JavaModelValidationIssue[] {
  try {
    new JavaModelValidator().validate(application, persistence);
  } catch (error) {
    return (error as JavaModelValidationError).issues;
  }
  return [];
}

describe("JavaModelValidator derived names", () => {
  it("accepts a 63 character table name and rejects a 64 character one", () => {
    expect(issuesOf(applicationOf([item("Item", "a".repeat(63))], "1.0"), true)).toEqual([]);
    const long = `A${"a".repeat(63)}`;
    expect(issuesOf(applicationOf([item("Item", long)], "1.0"), true)).toEqual([
      { code: "JAVA008", message: `Invalid derived plural '${long}' or table '${long.toLowerCase()}'.`, path: "entities[0].plural" },
    ]);
  });

  it("applies the reserved table name restriction to schema 1.1 only", () => {
    const orders = [item("Purchase", "Order")];
    expect(issuesOf(applicationOf(orders, "1.0"), true)).toEqual([]);
    expect(issuesOf(applicationOf(orders), true)).toEqual([
      { code: "JAVA008", message: "Invalid derived plural 'Order' or table 'order'.", path: "entities[0].plural" },
    ]);
  });

  it("reports each conflicting type, route and table name at the name path", () => {
    expect(issuesOf(applicationOf([item("Item"), item("Item")], "1.0"), true)).toEqual([
      { code: "JAVA009", message: "Derived type 'items' conflicts with entity 'Item'.", path: "entities[1].name" },
      { code: "JAVA009", message: "Derived route '/items' conflicts with entity 'Item'.", path: "entities[1].name" },
      { code: "JAVA009", message: "Derived table 'items' conflicts with entity 'Item'.", path: "entities[1].name" },
    ]);
  });

  it("reports a plural that cannot be turned into a type name", () => {
    expect(issuesOf(applicationOf([item("Item", "!!")], "1.0"), false)).toEqual([
      { code: "JAVA008", message: "Invalid plural for entity 'Item'.", path: "entities[0].plural" },
    ]);
  });
});

describe("planJavaRelationshipNames diagnostics", () => {
  const issuesFor = (entities: Entity[]) => planJavaRelationshipNames(applicationOf(entities)).issues;
  const relation = (name: string, target: Entity) => ({
    name,
    target,
    cardinality: "many-to-one" as const,
    required: true,
    onDelete: "restrict" as const,
  });
  const target: Entity = { name: "Customer", attributes: [identifier()] };
  const owner = (relationshipName: string, referenced: Entity = target): Entity => ({
    name: "Invoice",
    attributes: [identifier()],
    relationships: [relation(relationshipName, referenced)],
  });
  const relationshipPath = "entities[0].relationships[0].name";

  it("reports an entity whose table name cannot be derived", () => {
    expect(issuesFor([{ name: "!!", attributes: [identifier()] }])).toEqual([
      { code: "JAVA010", message: "Cannot derive a valid table name.", path: "entities[0].name" },
    ]);
  });

  it("reports an attribute whose name cannot be derived", () => {
    expect(issuesFor([{ name: "Invoice", attributes: [identifier(), text("!!")] }])).toEqual([
      { code: "JAVA010", message: "Cannot derive a valid attribute name.", path: "entities[0].attributes[1].name" },
    ]);
  });

  it("reports a reserved SQL identifier and inconsistent Java accessors", () => {
    expect(issuesFor([{ name: "Invoice", attributes: [identifier(), text("user"), text("my_field")] }])).toEqual([
      { code: "JAVA010", message: "Invalid or reserved SQL identifier 'user'.", path: "entities[0].attributes[1].name" },
      { code: "JAVA010", message: "Attribute 'my_field' produces inconsistent Java accessors.", path: "entities[0].attributes[2].name" },
    ]);
  });

  it("reports a relationship target without exactly one identifier", () => {
    expect(issuesFor([owner("customer", { name: "Customer", attributes: [text("code")] })])).toEqual([
      { code: "JAVA012", message: "Relationship target 'Customer' must have exactly one identifier.", path: "entities[0].relationships[0].target" },
    ]);
  });

  it("reports an unsupported target identifier type", () => {
    const unsupported: Entity = { name: "Customer", attributes: [identifier("money" as PrimitiveType)] };
    expect(issuesFor([owner("customer", unsupported)])).toEqual([
      { code: "JAVA013", message: "Relationship target 'Customer' identifier 'id' has unsupported type 'money'.", path: "entities[0].relationships[0].target" },
    ]);
  });

  it("reports a reserved relationship property", () => {
    expect(issuesFor([owner("New")])).toContainEqual({ code: "JAVA010", message: "Invalid Java property 'new'.", path: relationshipPath });
  });

  it("reports a relationship whose accessor collides with a generated one", () => {
    expect(issuesFor([owner("deletedAt")])).toContainEqual({
      code: "JAVA011",
      message: "Derived accessor 'getDeletedAt' conflicts with generated getDeletedAt.",
      path: relationshipPath,
    });
  });

  it("reports a relationship whose names cannot be derived", () => {
    expect(issuesFor([owner("!!")])).toEqual([
      { code: "JAVA010", message: "Cannot derive valid relationship names.", path: relationshipPath },
    ]);
  });

  it("declares no identifier import for a type that needs none", () => {
    const counted: Entity = { name: "Customer", attributes: [identifier("int32")] };
    const [planned] = planJavaRelationshipNames(applicationOf([owner("customer", counted), counted])).relationships;
    expect(planned).not.toHaveProperty("identifierImport");
  });
});

describe("planJavaRelationshipNames generated names and SQL identifier limits", () => {
  const issuesFor = (entities: Entity[]) => planJavaRelationshipNames(applicationOf(entities)).issues;
  const team: Entity = { name: "Team", attributes: [identifier()] };
  const referring = (name: string, relationshipName: string, attributes: Attribute[] = []): Entity => ({
    name,
    attributes: [identifier(), ...attributes],
    relationships: [{ name: relationshipName, target: team, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
  });
  const conflict = (index: number, scope: string, name: string, previous: string) => ({
    code: "JAVA011",
    message: `Derived ${scope} '${name}' conflicts with ${previous}.`,
    path: `entities[0].attributes[${index}].name`,
  });
  const generated = (index: number, column: string, property: string, getter: string) => [
    conflict(index, "column", column, `generated ${column}`),
    conflict(index, "property", property, `generated ${property}`),
    conflict(index, "accessor", getter, `generated ${getter}`),
  ];
  const invalidSql = (name: string) => ({
    code: "JAVA010",
    message: `Invalid or reserved SQL identifier '${name}'.`,
    path: "entities[1].relationships[0].name",
  });

  it("reports both the column and the command property an attribute takes from a relationship", () => {
    expect(issuesFor([team, referring("Agent", "team", [text("teamId")])])).toStrictEqual([
      { code: "JAVA011", message: "Derived column 'team_id' conflicts with entities[1].attributes[1].name.", path: "entities[1].relationships[0].name" },
      { code: "JAVA011", message: "Derived property 'teamId' conflicts with entities[1].attributes[1].name.", path: "entities[1].relationships[0].name" },
    ]);
  });

  it("reserves the soft deletion names and the inherited accessor", () => {
    const agent: Entity = { name: "Agent", attributes: [identifier(), text("deletedAt"), text("deletionScope"), text("class")] };

    expect(issuesFor([agent])).toStrictEqual([
      ...generated(1, "deleted_at", "deletedAt", "getDeletedAt"),
      ...generated(2, "deletion_scope", "deletionScope", "getDeletionScope"),
      { code: "JAVA010", message: "Invalid Java property 'class'.", path: "entities[0].attributes[3].name" },
      conflict(3, "accessor", "getClass", "inherited Object.getClass"),
    ]);
  });

  it("reserves the auditing names on audited entities only", () => {
    const agent: Entity = { name: "Agent", attributes: [identifier(), text("createdAt"), text("updatedAt")] };

    expect(issuesFor([agent])).toStrictEqual([]);
    expect(issuesFor([{ ...agent, audited: true }])).toStrictEqual([
      ...generated(1, "created_at", "createdAt", "getCreatedAt"),
      ...generated(2, "updated_at", "updatedAt", "getUpdatedAt"),
    ]);
  });

  it("accepts a 63 character relationship column", () => {
    const name = "r".repeat(60);

    expect(issuesFor([team, referring("A", name)])).toStrictEqual([invalidSql(`fk_as_${name}_id`)]);
  });

  it("rejects a 64 character relationship column and a 64 character foreign key", () => {
    const column = "r".repeat(61);
    const foreignKey = "r".repeat(54);

    expect(issuesFor([team, referring("A", column)])).toStrictEqual([
      invalidSql(`${column}_id`),
      invalidSql(`fk_as_${column}_id`),
    ]);
    expect(issuesFor([team, referring("Ab", foreignKey)])).toStrictEqual([invalidSql(`fk_abs_${foreignKey}_id`)]);
  });
});
