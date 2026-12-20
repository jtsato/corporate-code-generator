import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity, PrimitiveType } from "@corporate-code-generator/core";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";
import { createJavaRelationshipCoreRestModels } from "../src/transformers/createJavaRelationshipCoreRestModels.js";
import { createJavaEntityTemplateModel } from "../src/transformers/createJavaEntityTemplateModel.js";
import { JavaModelValidator } from "../src/validation/JavaModelValidator.js";
import { JavaModelValidationError } from "../src/validation/JavaModelValidationError.js";
import { JavaTestFixtureValueResolver } from "../src/fixtures/JavaTestFixtureValueResolver.js";

const id = { name: "id", type: "uuid" as const, identifier: true, required: true };
const customer: Entity = { name: "Customer", attributes: [id] };
const order: Entity = { name: "Order", attributes: [id], relationships: [
  { name: "billingCustomer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
  { name: "shippingCustomer", target: customer, cardinality: "many-to-one", required: false, onDelete: "restrict" },
] };
const application: ApplicationModel = { schemaVersion: "1.1", name: "orders", namespace: "io.example", entities: [order, customer] };

describe("prepared relationship Core/REST models", () => {
  it("keeps domain objects distinct from command and response identifiers", () => {
    const plan = planJavaRelationshipNames(application);
    expect(plan.issues).toEqual([]);
    const models = createJavaRelationshipCoreRestModels(plan.relationships, application, "io.example");
    expect(models).toHaveLength(2);
    expect(models[0]).toMatchObject({
      domainField: { name: "billingCustomer", type: "Customer", import: "io.example.core.domains.customer.model.Customer", required: true },
      identifierField: { name: "billingCustomerId", type: "UUID", import: "java.util.UUID", required: true },
      patchPresenceField: { name: "billingCustomerIdProvided", type: "boolean" },
      responseExpression: "entity.getBillingCustomer() == null ? null : entity.getBillingCustomer().getId()",
      identifierFixtureExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111112")',
      identifierFixtureJsonLiteral: '"11111111-1111-1111-1111-111111111112"',
      domainFixtureExpression: 'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"))',
      required: true,
    });
    expect(models[1]).toMatchObject({
      identifierField: { name: "shippingCustomerId", required: false },
      patchPresenceField: { name: "shippingCustomerIdProvided" },
      identifierFixtureExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111113")',
      domainFixtureExpression: 'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111113"))',
    });
    expect(models[0]!.domainFixtureImports).toEqual(expect.arrayContaining([
      "java.util.UUID",
      "io.example.core.domains.customer.model.Customer",
    ]));
    const domain = createJavaEntityTemplateModel(order, "io.example.core.domains.order.model", undefined, true, models.map((model) => model.domainField));
    expect(domain.fields).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "billingCustomer", type: "Customer" }),
      expect.objectContaining({ name: "shippingCustomer", type: "Customer" }),
    ]));
    expect(domain.fields.map((field) => field.name)).not.toContain("billingCustomerId");
  });

  it("does not add fields for an entity without relationships", () => {
    expect(createJavaRelationshipCoreRestModels([], application, "io.example")).toEqual([]);
  });

  it.each([
    ["string", "String", '"sample-2"', 'new Customer("sample-2")'],
    ["boolean", "Boolean", "false", "new Customer(false)"],
    ["int32", "Integer", "43", "new Customer(43)"],
    ["int64", "Long", "43", "new Customer(43L)"],
    ["decimal", "BigDecimal", "124.45", 'new Customer(new BigDecimal("124.45"))'],
    ["uuid", "UUID", '"11111111-1111-1111-1111-111111111112"', 'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"))'],
    ["date", "LocalDate", '"2026-01-16"', 'new Customer(LocalDate.parse("2026-01-16"))'],
    ["datetime", "OffsetDateTime", '"2026-01-15T10:31:00Z"', 'new Customer(OffsetDateTime.parse("2026-01-15T10:31:00Z"))'],
  ] as const)("derives a type-correct identifier and domain fixture for %s identifiers", (type, javaType, jsonLiteral, domainExpression) => {
    const target: Entity = { name: "Customer", attributes: [{ name: "customerKey", type: type as PrimitiveType, identifier: true, required: true }] };
    const owner: Entity = {
      name: "Order",
      attributes: [id],
      relationships: [{ name: "customer", target, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const model: ApplicationModel = { schemaVersion: "1.1", name: "orders", namespace: "io.example", entities: [owner, target] };
    const plan = planJavaRelationshipNames(model);
    expect(plan.issues).toEqual([]);
    const [relationship] = createJavaRelationshipCoreRestModels(plan.relationships, model, "io.example");
    expect(relationship!.identifierField).toMatchObject({ name: "customerId", type: javaType });
    expect(relationship!.identifierFixtureJsonLiteral).toBe(jsonLiteral);
    expect(relationship!.domainFixtureExpression).toBe(domainExpression);
  });

  it("constructs multi-field, audited and nested target domains coherently", () => {
    const country: Entity = {
      name: "Country",
      attributes: [
        { name: "id", type: "int64", identifier: true, required: true },
        { name: "name", type: "string", required: true },
      ],
    };
    const customerEntity: Entity = {
      name: "Customer",
      audited: true,
      attributes: [
        { name: "id", type: "uuid", identifier: true, required: true },
        { name: "displayName", type: "string", required: true },
        { name: "active", type: "boolean" },
      ],
      relationships: [{ name: "country", target: country, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const orderEntity: Entity = {
      name: "Order",
      attributes: [{ name: "id", type: "uuid", identifier: true, required: true }],
      relationships: [{ name: "customer", target: customerEntity, cardinality: "many-to-one", required: true, onDelete: "restrict" }],
    };
    const model: ApplicationModel = { schemaVersion: "1.1", name: "orders", namespace: "io.example", entities: [orderEntity, customerEntity, country] };
    const plan = planJavaRelationshipNames(model);
    expect(plan.issues).toEqual([]);
    const [relationship] = createJavaRelationshipCoreRestModels(plan.relationships, model, "io.example");
    expect(relationship!.domainFixtureExpression).toContain("new Customer(UUID.fromString(\"11111111-1111-1111-1111-111111111112\"), \"sample-2\", true, LocalDateTime.parse(\"2026-01-15T10:30:00\"), LocalDateTime.parse(\"2026-01-15T10:31:00\"), new Country(43L, \"sample-2\"))");
    expect(relationship!.domainFixtureImports).toEqual(expect.arrayContaining([
      "java.time.LocalDateTime",
      "io.example.core.domains.customer.model.Customer",
      "io.example.core.domains.country.model.Country",
    ]));
  });

  it("fails closed when required relationships form a cycle", () => {
    const nodeA: Entity = { name: "NodeA", attributes: [id], relationships: [] };
    const nodeB: Entity = { name: "NodeB", attributes: [id], relationships: [] };
    (nodeA as { relationships?: unknown }).relationships = [{ name: "nodeB", target: nodeB, cardinality: "many-to-one", required: true, onDelete: "restrict" }];
    (nodeB as { relationships?: unknown }).relationships = [{ name: "nodeA", target: nodeA, cardinality: "many-to-one", required: true, onDelete: "restrict" }];
    const model: ApplicationModel = { schemaVersion: "1.1", name: "nodes", namespace: "io.example", entities: [nodeA, nodeB] };
    const plan = planJavaRelationshipNames(model);
    expect(plan.issues).toEqual([]);
    expect(() => createJavaRelationshipCoreRestModels(plan.relationships, model, "io.example"))
      .toThrow("Cannot construct a domain fixture for 'NodeB' because its required relationships form a cycle.");
  });

  it("rejects unsupported relationship identifier types during validation with code and path", () => {
    const target = { name: "Customer", attributes: [{ name: "id", type: "unknown" as PrimitiveType, identifier: true, required: true }] } as unknown as Entity;
    const owner = { name: "Order", attributes: [id], relationships: [{ name: "customer", target, cardinality: "many-to-one" as const, required: true, onDelete: "restrict" as const }] } as Entity;
    const model = { schemaVersion: "1.1", name: "orders", namespace: "io.example", entities: [owner, target] } as ApplicationModel;
    const plan = planJavaRelationshipNames(model);
    expect(plan.issues).toEqual(expect.arrayContaining([expect.objectContaining({
      code: "JAVA013",
      path: "entities[0].relationships[0].target",
    })]));
    expect(plan.relationships).toEqual([]);
    try {
      new JavaModelValidator().validate(model, true);
      throw new Error("Expected validation to throw.");
    } catch (error) {
      expect(error).toBeInstanceOf(JavaModelValidationError);
      expect((error as JavaModelValidationError).issues).toEqual(expect.arrayContaining([expect.objectContaining({
        code: "JAVA013",
        path: "entities[0].relationships[0].target",
      })]));
    }
  });

  it("fails closed in the fixture resolver for an unknown primitive type", () => {
    expect(() => new JavaTestFixtureValueResolver().resolve("unknown" as PrimitiveType)).toThrow(
      "Unsupported Java test fixture primitive type 'unknown'.",
    );
  });
});
