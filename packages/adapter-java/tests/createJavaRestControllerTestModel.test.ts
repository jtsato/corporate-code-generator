import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";
import { createJavaRelationshipCoreRestModels } from "../src/transformers/createJavaRelationshipCoreRestModels.js";
import { createJavaRestControllerTestModel } from "../src/transformers/createJavaRestControllerTestModel.js";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";
import type { JavaRestControllerTestTemplateModel } from "../src/model/JavaRestControllerTestTemplateModel.js";

const uuidId = { name: "id", type: "uuid" as const, required: true, identifier: true };
const templatePack = join(import.meta.dirname, "..", "..", "..", "template-packs", "java-spring-clean-multimodule");

function relationshipsFor(entityName: string, application: ApplicationModel) {
  const plan = planJavaRelationshipNames(application);
  expect(plan.issues).toEqual([]);
  const entityIndex = application.entities.findIndex((entity) => entity.name === entityName);
  return createJavaRelationshipCoreRestModels(
    plan.relationships.filter((relationship) => relationship.entityIndex === entityIndex),
    application,
    "io.example",
  );
}

function relationshipApplication(): { readonly application: ApplicationModel; readonly order: Entity; readonly customer: Entity } {
  const tier: Entity = {
    name: "Tier",
    attributes: [
      { name: "id", type: "int64", required: true, identifier: true },
      { name: "code", type: "string", required: true },
    ],
  };
  const customer: Entity = {
    name: "Customer",
    audited: true,
    attributes: [
      uuidId,
      { name: "name", type: "string", required: true },
      { name: "alias", type: "string", required: false },
    ],
    relationships: [
      { name: "tier", target: tier, cardinality: "many-to-one", required: true, onDelete: "restrict" },
    ],
  };
  const order: Entity = {
    name: "Order",
    attributes: [
      uuidId,
      { name: "status", type: "string", required: false },
    ],
    relationships: [
      { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
      { name: "referrer", target: customer, cardinality: "many-to-one", required: false, onDelete: "restrict" },
    ],
  };
  return {
    order,
    customer,
    application: { schemaVersion: "1.1", name: "orders", namespace: "io.example", entities: [order, customer, tier] },
  };
}

describe("createJavaRestControllerTestModel", () => {
  it("keeps non-relationship controller test models unchanged", () => {
    const wallet: Entity = {
      name: "Wallet",
      attributes: [
        uuidId,
        { name: "balance", type: "decimal", required: true, identifier: false },
      ],
    };
    const model = createJavaRestControllerTestModel(wallet, "io.example");
    expect(model).toMatchObject({
      relationshipFields: [],
      entityConstructorArguments: ["WALLET_ID", "WALLET_BALANCE"],
      tombstoneConstructorArguments: ["WALLET_ID", "WALLET_BALANCE", "DELETED_AT"],
      createCommandArguments: ["WALLET_ID", "WALLET_BALANCE"],
      updateCommandArguments: ["WALLET_ID", "WALLET_BALANCE"],
      patchCommandArguments: ["WALLET_ID", "WALLET_BALANCE", "true"],
      createRequestMatchesExpectedBody: true,
      identifierRequiresParsing: true,
      invalidPathLiteral: "not-a-uuid",
      hasDistinctTombstoneExpectedBody: false,
      optionalRelationshipPatchScenarios: [],
      hasOptionalRelationshipPatchScenarios: false,
    });
    expect(model.invalidIdentifierRequestBody).toBe(String.raw`{\"id\":\"not-a-uuid\",\"balance\":123.45}`);
    expect(model.expectedBody).toBe(model.createRequestBody);
    expect(model.updateRequestBody).toBe(model.createRequestBody);
    expect(model.expectedBody).toBe(String.raw`{\"id\":\"11111111-1111-1111-1111-111111111111\",\"balance\":123.45}`);
    expect(model.patchRequestBody).toBe(String.raw`{\"balance\":123.45}`);
    expect(model.tombstoneExpectedBody).toBe(String.raw`{\"id\":\"11111111-1111-1111-1111-111111111111\",\"balance\":123.45,\"deletedAt\":\"2026-01-20T08:00:00Z\"}`);
  });

  it("adapts controller fixtures, commands, bodies and tombstone bodies to audited relationships", () => {
    const { application, customer } = relationshipApplication();
    const relationships = relationshipsFor("Customer", application);
    const model = createJavaRestControllerTestModel(customer, "io.example", undefined, undefined, relationships);
    expect(model.imports).toEqual(expect.arrayContaining([
      "io.example.core.domains.customer.model.Customer",
      "io.example.core.domains.tier.model.Tier",
      "java.time.LocalDateTime",
      "java.util.UUID",
    ]));
    expect(model.imports).not.toContain("java.time.OffsetDateTime");
    expect(model.relationshipFields).toEqual([
      {
        constantName: "CUSTOMER_TIER_ID",
        type: "Long",
        javaExpression: "43L",
        jsonName: "tierId",
        jsonLiteral: "43",
        domainConstructorArgument: 'new Tier(43L, "sample-2")',
        required: true,
      },
    ]);
    expect(model.entityConstructorArguments).toEqual([
      "CUSTOMER_ID",
      "CUSTOMER_NAME",
      "CUSTOMER_ALIAS",
      'LocalDateTime.parse("2026-01-15T10:30:00")',
      'LocalDateTime.parse("2026-01-15T10:31:00")',
      'new Tier(43L, "sample-2")',
    ]);
    expect(model.tombstoneConstructorArguments).toEqual([
      "CUSTOMER_ID",
      "CUSTOMER_NAME",
      "CUSTOMER_ALIAS",
      'LocalDateTime.parse("2026-01-15T10:30:00")',
      'LocalDateTime.parse("2026-01-15T10:31:00")',
      "DELETED_AT",
    ]);
    expect(model.createCommandArguments).toEqual(["CUSTOMER_ID", "CUSTOMER_NAME", "CUSTOMER_ALIAS", "CUSTOMER_TIER_ID"]);
    expect(model.patchCommandArguments).toEqual([
      "CUSTOMER_ID",
      "CUSTOMER_NAME",
      "true",
      "CUSTOMER_ALIAS",
      "true",
      "CUSTOMER_TIER_ID",
      "true",
    ]);
    expect(model.createRequestMatchesExpectedBody).toBe(false);
    expect(model.createRequestBody).not.toContain("createdAt");
    expect(model.expectedBody).toContain(String.raw`\"createdAt\":\"2026-01-15T10:30:00\"`);
    expect(model.expectedBody).toContain(String.raw`\"updatedAt\":\"2026-01-15T10:31:00\"`);
    expect(model.expectedBody).toContain(String.raw`\"tierId\":43`);
    expect(model.tombstoneExpectedBody).not.toContain("tierId");
    expect(model.tombstoneExpectedBody).toContain(String.raw`\"deletedAt\":\"2026-01-20T08:00:00Z\"`);
    expect(model.hasDistinctTombstoneExpectedBody).toBe(true);
    expect(model.optionalRelationshipPatchScenarios).toEqual([]);
  });

  it("builds absent, explicit null and supplied PATCH scenarios for optional relationships", () => {
    const { application, order } = relationshipApplication();
    const relationships = relationshipsFor("Order", application);
    const model = createJavaRestControllerTestModel(order, "io.example", undefined, undefined, relationships);
    expect(model.relationshipFields).toEqual([
      {
        constantName: "ORDER_CUSTOMER_ID",
        type: "UUID",
        javaExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111112")',
        jsonName: "customerId",
        jsonLiteral: '"11111111-1111-1111-1111-111111111112"',
        domainConstructorArgument: 'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3", LocalDateTime.parse("2026-01-15T10:30:00"), LocalDateTime.parse("2026-01-15T10:31:00"), new Tier(43L, "sample-2"))',
        required: true,
      },
      {
        constantName: "ORDER_REFERRER_ID",
        type: "UUID",
        javaExpression: 'UUID.fromString("11111111-1111-1111-1111-111111111113")',
        jsonName: "referrerId",
        jsonLiteral: '"11111111-1111-1111-1111-111111111113"',
        domainConstructorArgument: 'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111113"), "sample-2", "sample-3", LocalDateTime.parse("2026-01-15T10:30:00"), LocalDateTime.parse("2026-01-15T10:31:00"), new Tier(43L, "sample-2"))',
        required: false,
      },
    ]);
    expect(model.entityConstructorArguments).toEqual([
      "ORDER_ID",
      "ORDER_STATUS",
      'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111112"), "sample-2", "sample-3", LocalDateTime.parse("2026-01-15T10:30:00"), LocalDateTime.parse("2026-01-15T10:31:00"), new Tier(43L, "sample-2"))',
      'new Customer(UUID.fromString("11111111-1111-1111-1111-111111111113"), "sample-2", "sample-3", LocalDateTime.parse("2026-01-15T10:30:00"), LocalDateTime.parse("2026-01-15T10:31:00"), new Tier(43L, "sample-2"))',
    ]);
    expect(model.patchCommandArguments).toEqual([
      "ORDER_ID",
      "ORDER_STATUS",
      "true",
      "ORDER_CUSTOMER_ID",
      "true",
      "ORDER_REFERRER_ID",
      "true",
    ]);
    expect(model.createRequestMatchesExpectedBody).toBe(true);
    expect(model.createRequestBody).toBe(String.raw`{\"id\":\"11111111-1111-1111-1111-111111111111\",\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\",\"referrerId\":\"11111111-1111-1111-1111-111111111113\"}`);
    expect(model.hasDistinctTombstoneExpectedBody).toBe(true);
    expect(model.tombstoneExpectedBody).not.toContain("customerId");
    expect(model.optionalRelationshipPatchScenarios).toEqual([
      {
        testMethodSuffix: "ReferrerId",
        absentBody: String.raw`{\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\"}`,
        absentCommandArguments: [
          "ORDER_ID",
          "ORDER_STATUS",
          "true",
          "ORDER_CUSTOMER_ID",
          "true",
          "null",
          "false",
        ],
        nullBody: String.raw`{\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\",\"referrerId\":null}`,
        nullCommandArguments: [
          "ORDER_ID",
          "ORDER_STATUS",
          "true",
          "ORDER_CUSTOMER_ID",
          "true",
          "null",
          "true",
        ],
        suppliedBody: String.raw`{\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\",\"referrerId\":\"11111111-1111-1111-1111-111111111113\"}`,
        suppliedCommandArguments: [
          "ORDER_ID",
          "ORDER_STATUS",
          "true",
          "ORDER_CUSTOMER_ID",
          "true",
          "ORDER_REFERRER_ID",
          "true",
        ],
      },
    ]);
    expect(model.hasOptionalRelationshipPatchScenarios).toBe(true);
  });

  it("renders the controller test template with relationship fixtures, commands, bodies and PATCH presence scenarios", async () => {
    const { application, order, customer } = relationshipApplication();
    const engine = new NunjucksTemplateEngine([templatePack]);

    const orderModel: JavaRestControllerTestTemplateModel = createJavaRestControllerTestModel(
      order,
      "io.example",
      undefined,
      undefined,
      relationshipsFor("Order", application),
    );
    const orderSource = await engine.render("entrypoints-rest/domain/controller-test.java.njk", orderModel);
    expect(orderSource).toContain('private static final UUID ORDER_CUSTOMER_ID = UUID.fromString("11111111-1111-1111-1111-111111111112");');
    expect(orderSource).toContain('private static final UUID ORDER_REFERRER_ID = UUID.fromString("11111111-1111-1111-1111-111111111113");');
    expect(orderSource).toContain('return new Order(ORDER_ID, ORDER_STATUS, new Customer(');
    expect(orderSource).toContain(String.raw`private static final String EXPECTED_BODY = "{\"id\":\"11111111-1111-1111-1111-111111111111\",\"status\":\"sample\",\"customerId\":\"11111111-1111-1111-1111-111111111112\",\"referrerId\":\"11111111-1111-1111-1111-111111111113\"}";`);
    expect(orderSource).toContain("private static final String TOMBSTONE_EXPECTED_BODY = ");
    expect(orderSource).toContain("new CreateOrderCommand(ORDER_ID, ORDER_STATUS, ORDER_CUSTOMER_ID, ORDER_REFERRER_ID);");
    expect(orderSource).toContain("new UpdateOrderCommand(ORDER_ID, ORDER_STATUS, ORDER_CUSTOMER_ID, ORDER_REFERRER_ID);");
    expect(orderSource).toContain("new PatchOrderCommand(ORDER_ID, ORDER_STATUS, true, ORDER_CUSTOMER_ID, true, ORDER_REFERRER_ID, true);");
    expect(orderSource).toContain("void shouldPatchWithReferrerIdOmitted()");
    expect(orderSource).toContain("new PatchOrderCommand(ORDER_ID, ORDER_STATUS, true, ORDER_CUSTOMER_ID, true, null, false);");
    expect(orderSource).toContain("void shouldPatchWithReferrerIdExplicitNull()");
    expect(orderSource).toContain("new PatchOrderCommand(ORDER_ID, ORDER_STATUS, true, ORDER_CUSTOMER_ID, true, null, true);");
    expect(orderSource).toContain("void shouldPatchWithReferrerIdSupplied()");
    expect(orderSource).toContain("new PatchOrderCommand(ORDER_ID, ORDER_STATUS, true, ORDER_CUSTOMER_ID, true, ORDER_REFERRER_ID, true);");
    expect(orderSource).toContain(".content(EXPECTED_BODY)");
    expect(orderSource).toContain(".andExpect(content().json(TOMBSTONE_EXPECTED_BODY))");

    const customerModel = createJavaRestControllerTestModel(
      customer,
      "io.example",
      undefined,
      undefined,
      relationshipsFor("Customer", application),
    );
    const customerSource = await engine.render("entrypoints-rest/domain/controller-test.java.njk", customerModel);
    expect(customerSource).toContain("import java.time.LocalDateTime;");
    expect(customerSource).not.toContain("OffsetDateTime");
    expect(customerSource).toContain('private static final Long CUSTOMER_TIER_ID = 43L;');
    expect(customerSource).toContain('LocalDateTime.parse("2026-01-15T10:30:00")');
    expect(customerSource).toContain('new Tier(43L, "sample-2")');
    expect(customerSource).toContain(String.raw`.content("{\"id\":\"11111111-1111-1111-1111-111111111111\",\"name\":\"sample\",\"alias\":\"sample-2\",\"tierId\":43}")`);
    expect(customerSource).toContain(String.raw`\"createdAt\":\"2026-01-15T10:30:00\"`);
    expect(customerSource).toContain('return new Customer(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_ALIAS, LocalDateTime.parse("2026-01-15T10:30:00"), LocalDateTime.parse("2026-01-15T10:31:00"), new Tier(43L, "sample-2"));');
    expect(customerSource).toContain("return new CustomerTombstone(CUSTOMER_ID, CUSTOMER_NAME, CUSTOMER_ALIAS, LocalDateTime.parse(\"2026-01-15T10:30:00\"), LocalDateTime.parse(\"2026-01-15T10:31:00\"), DELETED_AT);");
    expect(customerSource).toContain("thenReturn(customerTombstone());");
  });

  it("orders command arguments identifier-first while keeping entity order and relationship suffix for non-first identifiers", async () => {
    const customer: Entity = {
      name: "Customer",
      attributes: [
        uuidId,
        { name: "name", type: "string", required: true },
      ],
    };
    const shipment: Entity = {
      name: "Shipment",
      attributes: [
        { name: "status", type: "string", required: true },
        uuidId,
        { name: "note", type: "string", required: false },
      ],
      relationships: [
        { name: "customer", target: customer, cardinality: "many-to-one", required: true, onDelete: "restrict" },
      ],
    };
    const application: ApplicationModel = {
      schemaVersion: "1.1",
      name: "shipments",
      namespace: "io.example",
      entities: [shipment, customer],
    };
    const model = createJavaRestControllerTestModel(
      shipment,
      "io.example",
      undefined,
      undefined,
      relationshipsFor("Shipment", application),
    );

    expect(model.identifierRequiresParsing).toBe(true);
    expect(model.entityConstructorArguments.slice(0, 3)).toEqual(["SHIPMENT_STATUS", "SHIPMENT_ID", "SHIPMENT_NOTE"]);
    expect(model.tombstoneConstructorArguments.slice(0, 3)).toEqual(["SHIPMENT_STATUS", "SHIPMENT_ID", "SHIPMENT_NOTE"]);
    expect(model.createCommandArguments).toEqual(["SHIPMENT_ID", "SHIPMENT_STATUS", "SHIPMENT_NOTE", "SHIPMENT_CUSTOMER_ID"]);
    expect(model.updateCommandArguments).toEqual(["SHIPMENT_ID", "SHIPMENT_STATUS", "SHIPMENT_NOTE", "SHIPMENT_CUSTOMER_ID"]);
    expect(model.patchCommandArguments).toEqual([
      "SHIPMENT_ID",
      "SHIPMENT_STATUS",
      "true",
      "SHIPMENT_NOTE",
      "true",
      "SHIPMENT_CUSTOMER_ID",
      "true",
    ]);
    expect(model.createRequestBody).toContain(String.raw`\"status\":\"sample\",\"id\":\"11111111-1111-1111-1111-111111111111\",\"note\":\"sample-2\"`);

    const engine = new NunjucksTemplateEngine([templatePack]);
    const source = await engine.render("entrypoints-rest/domain/controller-test.java.njk", model);
    expect(source).toContain("new CreateShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, SHIPMENT_NOTE, SHIPMENT_CUSTOMER_ID);");
    expect(source).toContain("new UpdateShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, SHIPMENT_NOTE, SHIPMENT_CUSTOMER_ID);");
    expect(source).toContain("new PatchShipmentCommand(SHIPMENT_ID, SHIPMENT_STATUS, true, SHIPMENT_NOTE, true, SHIPMENT_CUSTOMER_ID, true);");
    expect(source).toContain("new Shipment(SHIPMENT_STATUS, SHIPMENT_ID, SHIPMENT_NOTE,");
  });

  it("uses contract-safe identifier rejection for string identifiers and parse rejection for non-string identifiers", async () => {
    const tenant: Entity = {
      name: "Tenant",
      attributes: [
        { name: "id", type: "string", required: true, identifier: true },
        { name: "label", type: "string", required: true },
      ],
    };
    const tenantModel = createJavaRestControllerTestModel(tenant, "io.example");
    expect(tenantModel.identifierRequiresParsing).toBe(false);
    expect(tenantModel.invalidPathLiteral).toBe("");
    expect(tenantModel.invalidIdentifierRequestBody).toBe(String.raw`{\"id\":[],\"label\":\"sample-2\"}`);

    const engine = new NunjucksTemplateEngine([templatePack]);
    const tenantSource = await engine.render("entrypoints-rest/domain/controller-test.java.njk", tenantModel);
    expect(tenantSource).toContain("void shouldRejectInvalidIdentifier() throws Exception");
    expect(tenantSource).toContain(String.raw`.content("{\"id\":[],\"label\":\"sample-2\"}")`);
    expect(tenantSource).toContain(".andExpect(status().isBadRequest());");
    expect(tenantSource).not.toContain("/not-an-identifier");

    const wallet: Entity = {
      name: "Wallet",
      attributes: [
        uuidId,
        { name: "balance", type: "decimal", required: true, identifier: false },
      ],
    };
    const walletSource = await engine.render("entrypoints-rest/domain/controller-test.java.njk", createJavaRestControllerTestModel(wallet, "io.example"));
    expect(walletSource).toContain("void shouldRejectUnparseableIdentifier() throws Exception");
    expect(walletSource).toContain("get(\"/wallets/not-a-uuid\")");
    expect(walletSource).not.toContain("/not-an-identifier");
    expect(walletSource).not.toContain("shouldRejectInvalidIdentifier");
  });

  it("renders the centralized type-specific invalid path literal for datetime identifiers", async () => {
    const appointment: Entity = {
      name: "Appointment",
      attributes: [
        { name: "id", type: "datetime", required: true, identifier: true },
        { name: "label", type: "string", required: true },
      ],
    };
    const model = createJavaRestControllerTestModel(appointment, "io.example");
    expect(model.identifierRequiresParsing).toBe(true);
    expect(model.invalidPathLiteral).toBe("not-a-datetime");

    const engine = new NunjucksTemplateEngine([templatePack]);
    const source = await engine.render("entrypoints-rest/domain/controller-test.java.njk", model);
    expect(source).toContain("void shouldRejectUnparseableIdentifier() throws Exception");
    expect(source).toContain("get(\"/appointments/not-a-datetime\")");
    expect(source).not.toContain("/not-an-identifier");
  });
});
