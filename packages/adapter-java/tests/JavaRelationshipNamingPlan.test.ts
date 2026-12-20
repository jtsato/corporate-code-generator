import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";
import { JavaModelValidator } from "../src/validation/JavaModelValidator.js";

const id = { name: "id", type: "uuid" as const, identifier: true };
const customer: Entity = { name: "Customer", attributes: [id] };
const relation = (name: string) => ({ name, target: customer, cardinality: "many-to-one" as const, required: false, onDelete: "restrict" as const });
const model = (order: Entity, schemaVersion = "1.1"): ApplicationModel => ({ schemaVersion, name: "orders", namespace: "io.example", entities: [order, customer] });

describe("Java relationship naming plan", () => {
  it("plans simple and qualified routes and distinct FK names", () => {
    const single = planJavaRelationshipNames(model({ name: "Order", attributes: [id], relationships: [relation("customer")] }));
    expect(single.issues).toEqual([]);
    expect(single.relationships).toEqual([{ entityIndex: 0, relationshipIndex: 0, property: "customer", commandProperty: "customerId", column: "customer_id", foreignKey: "fk_orders_customer_id", route: "/customers/{id}/orders", targetEntityName: "Customer", targetType: "Customer", targetPackageSegment: "customer", identifierType: "UUID", identifierPrimitiveType: "uuid", identifierImport: "java.util.UUID", identifierName: "id", required: false }]);
    const multiple = planJavaRelationshipNames(model({ name: "Order", attributes: [id], relationships: [relation("billingCustomer"), relation("shippingCustomer")] }));
    expect(multiple.issues).toEqual([]);
    expect(multiple.relationships.map((item) => [item.column, item.route])).toEqual([
      ["billing_customer_id", "/customers/{id}/relationships/billing-customer/orders"],
      ["shipping_customer_id", "/customers/{id}/relationships/shipping-customer/orders"],
    ]);
  });
  it.each([[[]], [[id, { name: "otherId", type: "uuid" as const, identifier: true }]]])("rejects target with %s invalid identifiers", (attributes) => {
    const target: Entity = { name: "Customer", attributes };
    const application = model({ name: "Order", attributes: [id], relationships: [{ ...relation("customer"), target }] });
    const result = planJavaRelationshipNames(application);
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "JAVA012", path: "entities[0].relationships[0].target" })]));
    expect(result.relationships).toEqual([]);
  });
  it("derives the command identifier type from the resolved target", () => {
    const target: Entity = { name: "Customer", attributes: [{ name: "code", type: "int64", identifier: true }] };
    const result = planJavaRelationshipNames(model({ name: "Order", attributes: [id], relationships: [{ ...relation("customer"), target, required: true }] }));
    expect(result.issues).toEqual([]);
    expect(result.relationships[0]).toMatchObject({ targetType: "Customer", identifierName: "code", identifierType: "Long", required: true });
  });
  it("rejects attribute and FK normalization collisions and reports exact paths", () => {
    const result = planJavaRelationshipNames(model({ name: "Order", attributes: [id, { name: "customerId", type: "uuid" }], relationships: [relation("customer")] }));
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "JAVA011", path: "entities[0].relationships[0].name", message: expect.stringContaining("customer_id") }),
      expect.objectContaining({ code: "JAVA011", path: "entities[0].relationships[0].name", message: expect.stringContaining("customerId") }),
    ]));
  });
  it("detects normalized property, FK and route collisions", () => {
    const result = planJavaRelationshipNames(model({ name: "Order", attributes: [id], relationships: [relation("AB"), relation("A_B")] }));
    expect(result.issues.filter((issue) => issue.code === "JAVA011" && issue.path === "entities[0].relationships[1].name").map((issue) => issue.message)).toEqual(expect.arrayContaining([
      expect.stringContaining("column"), expect.stringContaining("property"), expect.stringContaining("route"), expect.stringContaining("constraint"),
    ]));
  });
  it.each(["select", "qualify", "user", "key"])("rejects reserved column %s in schema 1.1 only for persistence", (name) => {
    const application = model({ name: "Order", attributes: [id, { name, type: "string" }] });
    expect(() => new JavaModelValidator().validate(application, true)).toThrow(expect.objectContaining({ issues: expect.arrayContaining([expect.objectContaining({ code: "JAVA010", path: "entities[0].attributes[1].name" })]) }));
    expect(() => new JavaModelValidator().validate({ ...application, schemaVersion: "1.0" }, true)).not.toThrow();
    expect(() => new JavaModelValidator().validate(application, false)).not.toThrow();
  });
  it.each(["deletedAt", "deletionScope"])("reserves generated relationship property %s", (name) => {
    const result = planJavaRelationshipNames(model({ name: "Order", attributes: [id], relationships: [relation(name)] }));
    expect(result.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "JAVA011", path: "entities[0].relationships[0].name", message: expect.stringContaining("property") })]));
  });
  it.each(["createdAt", "updatedAt"])("reserves audited relationship property %s only for audited entities", (name) => {
    const entity = { name: "Order", attributes: [id], relationships: [relation(name)] };
    expect(planJavaRelationshipNames(model(entity)).issues).toEqual([]);
    expect(planJavaRelationshipNames(model({ ...entity, audited: true })).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "JAVA011", path: "entities[0].relationships[0].name", message: expect.stringContaining("property") })]));
  });
  it("rejects the actual inherited getClass accessor collision rather than treating Class as a keyword", () => {
    const result = planJavaRelationshipNames(model({ name: "Order", attributes: [id, { name: "Class", type: "string" }] }));
    expect(result.issues).toEqual([expect.objectContaining({ code: "JAVA011", path: "entities[0].attributes[1].name", message: expect.stringContaining("getClass") })]);
  });
  it("checks generated and normalized column collisions and SQL lengths", () => {
    const result = planJavaRelationshipNames(model({ name: "Order", audited: true, attributes: [id, { name: "createdAt", type: "string" }, { name: "firstName", type: "string" }, { name: "first_name", type: "string" }], relationships: [relation("x".repeat(62))] }));
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "JAVA011", path: "entities[0].attributes[1].name" }),
      expect.objectContaining({ code: "JAVA011", path: "entities[0].attributes[3].name" }),
      expect.objectContaining({ code: "JAVA010", path: "entities[0].relationships[0].name" }),
    ]));
  });
});
