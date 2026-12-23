import { describe, expect, it } from "vitest";

import type {
  ApplicationModel,
  Attribute,
  Entity,
  GenerationArtifactProducer,
  GenerationRequest,
  Relationship,
} from "@corporate-code-generator/core";

import { DotNetCleanArchitectureBootstrapArtifactProducer } from "../src/generation/DotNetCleanArchitectureBootstrapArtifactProducer.js";
import { DotNetCleanArchitectureBuildArtifactProducer } from "../src/generation/DotNetCleanArchitectureBuildArtifactProducer.js";
import { DotNetCleanArchitectureInfraPersistenceArtifactProducer } from "../src/generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";
import type { DotNetEntityTemplateModel } from "../src/model/DotNetTemplateModels.js";
import type { PersistenceOption } from "../src/options/PersistenceOption.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const guid = (index: number): string => `00000000-0000-4000-8000-00000000000${index}`;
const literal = (index: number): string => `new Guid("${guid(index)}")`;
const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };
const total: Attribute = { name: "total", type: "decimal", required: true, identifier: false };
const active: Attribute = { name: "active", type: "boolean", required: true, identifier: false };

function relation(name: string, target: Entity, required = true): Relationship {
  return { name, target, cardinality: "many-to-one", required, onDelete: "restrict" };
}

/** A diamond: an order points to a customer twice and to a region, and a customer points to a region. */
const region: Entity = { name: "Region", attributes: [{ ...id, name: "code", type: "string" }] };
const customer: Entity = { name: "Customer", audited: true, attributes: [id], relationships: [relation("region", region)] };
const order: Entity = {
  name: "Order",
  attributes: [id, total],
  relationships: [relation("region", region, false), relation("shippingCustomer", customer, false), relation("billingCustomer", customer)],
};
const note: Entity = { name: "Note", attributes: [id] };

function applicationOf(...entities: Entity[]): ApplicationModel {
  return { schemaVersion: "1.1", name: "orders", namespace: "io.example.sales", entities };
}

const diamond = applicationOf(order, customer, region, note);

function transform(application: ApplicationModel = diamond, persistence: PersistenceOption = "memory") {
  return new DotNetApplicationTransformer().transform(application, persistence);
}

function entityOf(typeName: string, application: ApplicationModel = diamond, persistence: PersistenceOption = "memory"): DotNetEntityTemplateModel {
  return transform(application, persistence).entities.find((entity) => entity.typeName === typeName) as DotNetEntityTemplateModel;
}

const AUDIT = [
  { name: "CreatedAt", value: "new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero)" },
  { name: "UpdatedAt", value: "new DateTimeOffset(2026, 1, 2, 3, 4, 5, TimeSpan.Zero)" },
];
const TRANSACTION = {
  typeName: "PersistenceTransaction",
  namespace: "Io.Example.Sales.Infra.Persistence.Commons.Transactions",
  testNamespace: "Io.Example.Sales.IntegrationTest.Infra.Persistence.Commons.Transactions",
};
const INFRA = "Io.Example.Sales.Infra.Persistence.Domains";
const ORDERS = { typeName: "OrderRepository", field: "orderRepository", namespace: `${INFRA}.Orders.Repositories` };
const CUSTOMERS = { typeName: "CustomerRepository", field: "customerRepository", namespace: `${INFRA}.Customers.Repositories` };
const REGIONS = { typeName: "RegionRepository", field: "regionRepository", namespace: `${INFRA}.Regions.Repositories` };

describe("the checks of a child", () => {
  it("run by table and then by foreign key, whatever the declaration order, and skip an absent optional parent", () => {
    expect(entityOf("Order").guards?.parentChecks).toEqual([
      {
        condition: "await customerRepository.FindByIdAsync(entity.BillingCustomerId, cancellationToken) is null",
        messageKey: "customer.not-found",
        message: "Customer was not found.",
        restoreCondition: "await customerRepository.FindByIdAsync(current.BillingCustomerId, cancellationToken) is null",
        restoreMessageKey: "order.billing-customer-deleted",
        restoreMessage: "Order cannot be restored because its billing customer is deleted.",
      },
      {
        condition: "entity.ShippingCustomerId is { } shippingCustomerId && await customerRepository.FindByIdAsync(shippingCustomerId, cancellationToken) is null",
        messageKey: "customer.not-found",
        message: "Customer was not found.",
        restoreCondition: "current.ShippingCustomerId is { } shippingCustomerId && await customerRepository.FindByIdAsync(shippingCustomerId, cancellationToken) is null",
        restoreMessageKey: "order.shipping-customer-deleted",
        restoreMessage: "Order cannot be restored because its shipping customer is deleted.",
      },
      {
        condition: "entity.RegionId is { } regionId && await regionRepository.FindByIdAsync(regionId, cancellationToken) is null",
        messageKey: "region.not-found",
        message: "Region was not found.",
        restoreCondition: "current.RegionId is { } regionId && await regionRepository.FindByIdAsync(regionId, cancellationToken) is null",
        restoreMessageKey: "order.region-deleted",
        restoreMessage: "Order cannot be restored because its region is deleted.",
      },
    ]);
  });

  it("read each parent repository once, and offer its own repository a lookup per foreign key", () => {
    const { guards } = entityOf("Order");

    expect(guards?.transaction).toEqual(TRANSACTION);
    expect(guards?.parentRepositories).toEqual([CUSTOMERS, REGIONS]);
    expect(guards?.childRepositories).toEqual([]);
    expect(guards?.childChecks).toEqual([]);
    expect(guards?.foreignKeyLookups).toEqual([
      { methodName: "ExistsActiveByRegionIdAsync", property: "RegionId", type: "string" },
      { methodName: "ExistsActiveByShippingCustomerIdAsync", property: "ShippingCustomerId", type: "Guid" },
      { methodName: "ExistsActiveByBillingCustomerIdAsync", property: "BillingCustomerId", type: "Guid" },
    ]);
  });

  it("find both samples of every parent in the provider tests", () => {
    expect(entityOf("Order").guards?.tests).toEqual({
      parentStores: [
        {
          repository: CUSTOMERS,
          entityType: "CustomerEntity",
          modelsNamespace: `${INFRA}.Customers.Models`,
          records: [
            [{ name: "Id", value: literal(1) }, { name: "RegionId", value: '"sample"' }, ...AUDIT],
            [{ name: "Id", value: literal(2) }, { name: "RegionId", value: '"sample-2"' }, ...AUDIT],
          ],
        },
        {
          repository: REGIONS,
          entityType: "RegionEntity",
          modelsNamespace: `${INFRA}.Regions.Models`,
          records: [[{ name: "Code", value: '"sample"' }], [{ name: "Code", value: '"sample-2"' }]],
        },
      ],
      writeUsings: [
        TRANSACTION.namespace,
        `${INFRA}.Customers.Repositories`,
        `${INFRA}.Customers.Models`,
        `${INFRA}.Regions.Repositories`,
        `${INFRA}.Regions.Models`,
      ],
      writeArguments: ", customerRepository, regionRepository, new PersistenceTransaction()",
      deleteUsings: [],
      deleteArguments: "",
    });
  });
});

describe("the checks of a parent", () => {
  it("run by the table of the child and then by foreign key", () => {
    const { guards } = entityOf("Region");

    expect(guards?.childChecks).toEqual([
      {
        condition: "await customerRepository.ExistsActiveByRegionIdAsync(id, cancellationToken)",
        messageKey: "region.has-customers",
        message: "Region has active customers.",
      },
      {
        condition: "await orderRepository.ExistsActiveByRegionIdAsync(id, cancellationToken)",
        messageKey: "region.has-orders",
        message: "Region has active orders.",
      },
    ]);
    expect(guards?.childRepositories).toEqual([CUSTOMERS, ORDERS]);
    expect(guards?.tests).toEqual({
      parentStores: [],
      writeUsings: [],
      writeArguments: "",
      deleteUsings: [TRANSACTION.namespace, `${INFRA}.Customers.Repositories`, `${INFRA}.Orders.Repositories`],
      deleteArguments: ", new CustomerRepository(), new OrderRepository(), new PersistenceTransaction()",
    });
  });

  it("cover every relationship of one child, and stand next to its own checks as a child", () => {
    const { guards } = entityOf("Customer");

    expect(guards?.childChecks.map(({ condition, messageKey }) => [condition, messageKey])).toEqual([
      ["await orderRepository.ExistsActiveByBillingCustomerIdAsync(id, cancellationToken)", "customer.has-orders"],
      ["await orderRepository.ExistsActiveByShippingCustomerIdAsync(id, cancellationToken)", "customer.has-orders"],
    ]);
    expect(guards?.childRepositories).toEqual([ORDERS]);
    expect(guards?.parentRepositories).toEqual([REGIONS]);
  });
});

describe("the tests of a relationship", () => {
  it("work on a third parent, so the test can delete it", () => {
    const tests = entityOf("Order").guardTests;
    const childBody = (billing: number): string =>
      `{"id":"${guid(1)}","total":1.5,"regionId":"sample","shippingCustomerId":"${guid(2)}","billingCustomerId":"${guid(billing)}"}`;
    const childRecord = (billing: number) => [
      { name: "Id", value: literal(1) },
      { name: "Total", value: "1.5m" },
      { name: "RegionId", value: '"sample"' },
      { name: "ShippingCustomerId", value: literal(2) },
      { name: "BillingCustomerId", value: literal(billing) },
    ];

    expect(tests?.map(({ names }) => names)).toEqual(["Region", "ShippingCustomer", "BillingCustomer"].map((segment) => ({
      providerTests: `GetOrderPageBy${segment}GuardTests`,
      raceTests: `GetOrderPageBy${segment}RaceTests`,
      httpTests: `GetOrderPageBy${segment}HttpRuleTests`,
    })));
    expect(tests?.[2]).toMatchObject({
      transaction: TRANSACTION,
      child: {
        typeName: "Order",
        repository: ORDERS,
        identifierValue: literal(1),
        initializers: childRecord(3),
        otherInitializers: childRecord(1),
        route: "/orders",
        path: `/orders/${guid(1)}`,
        body: childBody(3),
        otherBody: childBody(1),
        patchBody: `{"billingCustomerId":"${guid(3)}"}`,
        notFoundMessage: "Order was not found.",
      },
      parent: {
        typeName: "Customer",
        providersNamespace: `${INFRA}.Customers.Providers`,
        audited: true,
        repository: CUSTOMERS,
        identifierValue: literal(3),
        initializers: [{ name: "Id", value: literal(3) }, { name: "RegionId", value: '"sample"' }, ...AUDIT],
        route: "/customers",
        path: `/customers/${guid(3)}`,
        body: `{"id":"${guid(3)}","regionId":"sample"}`,
      },
      parentStores: [{ repository: CUSTOMERS }, { repository: REGIONS }],
      usings: [
        `${INFRA}.Customers.Repositories`,
        `${INFRA}.Regions.Repositories`,
        `${INFRA}.Orders.Repositories`,
        `${INFRA}.Customers.Models`,
        `${INFRA}.Regions.Models`,
      ],
      writeArguments: ", customerRepository, regionRepository, transaction",
      deleteArguments: ", orderRepository, transaction",
      localeTag: "pt-BR",
      missingParent: {
        messageKey: "customer.not-found",
        message: "Customer was not found.",
        localizedMessage: "Recurso Customer não encontrado.",
      },
      hasChildren: {
        messageKey: "customer.has-orders",
        message: "Customer has active orders.",
        localizedMessage: "Customer: existem registros ativos de Order.",
      },
      deletedParent: {
        messageKey: "order.billing-customer-deleted",
        message: "Order cannot be restored because its billing customer is deleted.",
        localizedMessage: "Order: não é possível restaurar porque o registro de Customer foi excluído.",
      },
    });
    expect(tests?.[2]?.parentSteps).toEqual(entityOf("Order").parentSteps);
  });

  it("share the repository of the child under test and create the one of any other child", () => {
    expect(entityOf("Order").guardTests?.[0]).toMatchObject({
      parent: { audited: false, identifierValue: '"sample-3"', path: "/regions/sample-3" },
      deleteArguments: ", new CustomerRepository(), orderRepository, transaction",
    });
  });

  it.each<[string, Entity, number]>([
    ["a unique boolean", { name: "Parent", attributes: [id, { ...active, unique: true }] }, 0],
    ["a boolean identifier", { name: "Parent", attributes: [{ ...active, identifier: true }] }, 0],
    ["a unique group of booleans", { name: "Parent", attributes: [id, active, { ...active, name: "open" }], uniqueGroups: [["active", "open"]] }, 0],
    ["a boolean that may repeat", { name: "Parent", attributes: [id, active] }, 1],
    ["a boolean in a wider unique group", { name: "Parent", attributes: [id, active, total], uniqueGroups: [["active", "total"]] }, 1],
    ["another unique value", { name: "Parent", attributes: [id, active, { ...total, unique: true }] }, 1],
  ])("exist only when a third parent can be stored: %s", (_, parent, count) => {
    const child = entityOf("Order", applicationOf(parent, { name: "Order", attributes: [id], relationships: [relation("parent", parent)] }));

    expect(child.guardTests).toHaveLength(count);
    expect(child.guards?.parentChecks).toHaveLength(1);
  });
});

describe("the persistence option", () => {
  it("enforces the same checks with both, and locks rows in efcore only", () => {
    for (const typeName of ["Order", "Customer", "Region"]) {
      const memory = entityOf(typeName).guards;
      const efcore = entityOf(typeName, diamond, "efcore").guards;

      expect(efcore?.parentChecks, typeName).toEqual(memory?.parentChecks);
      expect(efcore?.childChecks, typeName).toEqual(memory?.childChecks);
      expect(memory?.ownLocks, typeName).toEqual([]);
      expect(memory?.parentLocks, typeName).toEqual([]);
      expect(efcore?.ownLocks, typeName).toEqual([typeName === "Region" ? "Code" : "Id"]);
    }
  });

  it("locks the parents in the one order of the application, with every foreign key to one table in one call", () => {
    expect(entityOf("Order", diamond, "efcore").guards?.parentLocks).toEqual([
      {
        field: "customerRepository",
        identifiers: "entity.BillingCustomerId, entity.ShippingCustomerId",
        restoreIdentifiers: "current.BillingCustomerId, current.ShippingCustomerId",
      },
      { field: "regionRepository", identifiers: "entity.RegionId", restoreIdentifiers: "current.RegionId" },
    ]);
    expect(entityOf("Region", diamond, "efcore").guards?.parentLocks).toEqual([]);
  });

  it("maps every foreign key to the stored parent", () => {
    expect(entityOf("Order", diamond, "efcore").guards?.foreignKeys).toEqual([
      { property: "RegionId", targetType: "RegionEntity" },
      { property: "ShippingCustomerId", targetType: "CustomerEntity" },
      { property: "BillingCustomerId", targetType: "CustomerEntity" },
    ]);
  });

  it("stores every ancestor before the entity in the efcore tests, and takes the services from the database", () => {
    const { guards } = entityOf("Order", diamond, "efcore");
    const service = (typeName: string): string => `, database.Services.GetRequiredService<${typeName}>()`;

    expect(guards?.tests.parentStores).toEqual([]);
    expect(guards?.tests.ancestorRecords?.map(({ entityType, modelsNamespace }) => [entityType, modelsNamespace])).toEqual([
      ["RegionEntity", `${INFRA}.Regions.Models`],
      ["RegionEntity", `${INFRA}.Regions.Models`],
      ["CustomerEntity", `${INFRA}.Customers.Models`],
      ["CustomerEntity", `${INFRA}.Customers.Models`],
    ]);
    expect(guards?.tests.ancestorRecords?.[2]?.initializers).toEqual([
      { name: "Id", value: literal(1) },
      { name: "RegionId", value: '"sample"' },
      ...AUDIT,
    ]);
    expect(guards?.tests.ancestorRecords?.[3]?.initializers[0]).toEqual({ name: "Id", value: literal(2) });
    expect(guards?.tests).toMatchObject({
      writeUsings: [TRANSACTION.namespace, CUSTOMERS.namespace, REGIONS.namespace],
      writeArguments: ["CustomerRepository", "RegionRepository", "PersistenceTransaction"].map(service).join(""),
      deleteUsings: [],
      deleteArguments: "",
    });
    expect(entityOf("Region", diamond, "efcore").guards?.tests).toEqual({
      parentStores: [],
      ancestorRecords: [],
      writeUsings: [],
      writeArguments: "",
      deleteUsings: [TRANSACTION.namespace, CUSTOMERS.namespace, ORDERS.namespace],
      deleteArguments: ["CustomerRepository", "OrderRepository", "PersistenceTransaction"].map(service).join(""),
    });
  });

  it("races a child against its parent only where both lock one record of a common parent", () => {
    // The two samples of an order point to the region of the customer; a customer has no parent in common with its region.
    expect(entityOf("Order", diamond, "efcore").guardTests?.map(({ foreignKey, sharesAParentRecord }) => [foreignKey, sharesAParentRecord])).toEqual([
      ["RegionId", false],
      ["ShippingCustomerId", true],
      ["BillingCustomerId", true],
    ]);
    expect(entityOf("Customer", diamond, "efcore").guardTests?.map(({ sharesAParentRecord }) => sharesAParentRecord)).toEqual([false]);

    // The second relationship of an entity takes the samples in the other order, so these point to two regions.
    const apart: Entity = { name: "Order", attributes: [id], relationships: [relation("customer", customer), relation("region", region)] };
    // Two parents with the same identifier value, but of different types.
    const warehouse: Entity = { name: "Warehouse", attributes: [{ ...id, name: "code", type: "string" }] };
    const unrelated: Entity = { name: "Order", attributes: [id], relationships: [relation("warehouse", warehouse), relation("customer", customer)] };
    for (const child of [apart, unrelated]) {
      expect(entityOf("Order", applicationOf(child, customer, region, warehouse), "efcore").guardTests?.map(({ sharesAParentRecord }) => sharesAParentRecord))
        .toEqual([false, false]);
    }
  });

  it("leaves an entity without relationships, and an application without them, as they were", () => {
    expect(entityOf("Note")).not.toHaveProperty("guards");
    expect(entityOf("Note")).not.toHaveProperty("guardTests");
    expect(transform().infraPersistence.transaction).toEqual(TRANSACTION);
    expect(transform(applicationOf(note)).infraPersistence).not.toHaveProperty("transaction");
    expect(JSON.stringify(transform(applicationOf(note)).bootstrap)).not.toContain("Transaction");
  });

  it("registers the transaction once and per request in efcore, where it uses the context of the request", () => {
    const { bootstrap } = transform(diamond, "efcore");

    expect(bootstrap.infraPersistenceRegistrations.filter(({ typeArguments }) => typeArguments === "PersistenceTransaction"))
      .toEqual([{ method: "AddScoped", typeArguments: "PersistenceTransaction" }]);
  });

  it("registers the gate once, before the providers, and asserts it for the entities that use it", () => {
    const { bootstrap } = transform();
    const gate = { service: "PersistenceTransaction", implementation: "PersistenceTransaction" };

    expect(bootstrap.infraPersistenceRegistrations[0]).toEqual({ method: "AddSingleton", typeArguments: "PersistenceTransaction" });
    expect(bootstrap.infraPersistenceRegistrations.filter(({ typeArguments }) => typeArguments === "PersistenceTransaction")).toHaveLength(1);
    expect(bootstrap.infraPersistenceRegistrationsUsings).toContain(TRANSACTION.namespace);
    expect(bootstrap.compositionRootTestUsings).toContain(TRANSACTION.namespace);
    expect(bootstrap.entities.map(({ singletonAssertions }) =>
      singletonAssertions.filter(({ service }) => service === gate.service))).toEqual([[gate], [gate], [gate], []]);
  });

  it("carries the texts of both conflicts in both locales, each key once", () => {
    const conflicts = transform().webApi.localization.catalogs.map(({ entries }) =>
      entries.filter(({ key }) => /\.has-|-deleted$/.test(key)).map(({ key, text }) => [key, text]));

    expect(conflicts[0]).toEqual([
      ["region.has-orders", "Region has active orders."],
      ["order.region-deleted", "Order cannot be restored because its region is deleted."],
      ["customer.has-orders", "Customer has active orders."],
      ["order.shipping-customer-deleted", "Order cannot be restored because its shipping customer is deleted."],
      ["order.billing-customer-deleted", "Order cannot be restored because its billing customer is deleted."],
      ["region.has-customers", "Region has active customers."],
      ["customer.region-deleted", "Customer cannot be restored because its region is deleted."],
    ]);
    expect(conflicts[1]?.slice(0, 2)).toEqual([
      ["region.has-orders", "Region: existem registros ativos de Order."],
      ["order.region-deleted", "Order: não é possível restaurar porque o registro de Region foi excluído."],
    ]);
  });

  it.each<[string, ApplicationModel, PersistenceOption | undefined, boolean]>([
    ["memory with relationships", diamond, "memory", true],
    ["no option with relationships", diamond, undefined, true],
    ["efcore with relationships, where the locks cover every process", diamond, "efcore", false],
    ["memory without relationships", applicationOf(note), "memory", false],
  ])("warns in the README that the rule covers one process: %s", (_, application, persistence, warned) => {
    const readme = new DotNetApplicationTransformer().transformReadme(application, {
      sdkVersion: "10.0.115",
      targetFramework: "net10.0",
      languageVersion: "14",
      moduleIds: ["core", "infra-persistence"],
      ...(persistence === undefined ? {} : { persistence }),
    });
    const warning = "An active record always keeps an active parent, but only inside one running process: each instance has its own data and its own gate, so run a single instance.";

    expect(readme.persistence?.endsWith(` ${warning}`)).toBe(warned);
    expect(readme.persistence?.includes("process")).toBe(warned);
    expect(readme.persistence?.includes("in one PostgreSQL transaction")).toBe(persistence === "efcore");
  });

  it("puts the steps for an existing database in the README of efcore only, one block per foreign key", () => {
    const readmeOf = (application: ApplicationModel, persistence: PersistenceOption) =>
      new DotNetApplicationTransformer().transformReadme(application, {
        sdkVersion: "10.0.115",
        targetFramework: "net10.0",
        languageVersion: "14",
        moduleIds: ["core", "infra-persistence"],
        persistence,
      });

    expect(readmeOf(diamond, "memory").relationships).toBeUndefined();
    expect(readmeOf(applicationOf(note), "efcore").relationships).toBeUndefined();
    expect(readmeOf(diamond, "efcore").relationships?.raceTestVariable).toBe("POSTGRES_TEST_CONNECTION");
    expect(readmeOf(diamond, "efcore").relationships?.schemaSteps.map((steps) => steps.slice(0, 2))).toEqual([
      ["-- orders.RegionId -> regions", 'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "RegionId" text;'],
      ["-- orders.ShippingCustomerId -> customers", 'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "ShippingCustomerId" uuid;'],
      ["-- orders.BillingCustomerId -> customers", 'ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "BillingCustomerId" uuid;'],
      ["-- customers.RegionId -> regions", 'ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "RegionId" text;'],
    ]);
  });
});

describe("the artifacts of the rules", () => {
  function produce(producer: GenerationArtifactProducer, persistence: PersistenceOption, application: ApplicationModel = diamond) {
    return producer.produce({
      application,
      profile: {
        id: "dotnet-clean-architecture",
        version: "0.1.0",
        technology: { language: "csharp", languageVersion: "14", framework: "aspnetcore" },
      },
      modules: ["build", "core", "infra-persistence", "web-api", "bootstrap"].map((moduleId) => ({ id: moduleId, requires: [] })),
      options: new Map([["persistence", persistence]]),
    } as unknown as GenerationRequest);
  }

  function writeProviders(typeName: string): readonly string[] {
    return produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "memory")
      .filter(({ outputVariables }) => new RegExp(`^(Create|Update|Restore|Delete)${typeName}Provider$`).test(outputVariables.className ?? ""))
      .map(({ templateId }) => templateId);
  }

  it("are the guarded providers of a child, of a parent and of both, and the plain ones of any other entity", () => {
    const plain = (operation: string): string => `infra-persistence-${operation}-provider`;
    const guarded = (operation: string): string => `infra-persistence-guarded-${operation}-provider`;

    expect(writeProviders("Order")).toEqual([guarded("create"), guarded("update"), plain("delete"), guarded("restore")]);
    expect(writeProviders("Region")).toEqual([plain("create"), plain("update"), guarded("delete"), plain("restore")]);
    expect(writeProviders("Customer")).toEqual([guarded("create"), guarded("update"), guarded("delete"), guarded("restore")]);
    expect(writeProviders("Note")).toEqual([plain("create"), plain("update"), plain("delete"), plain("restore")]);
  });

  it("are one gate and its test, and one provider test and one HTTP test per relationship", () => {
    const infra = produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "memory");
    const bootstrap = produce(new DotNetCleanArchitectureBootstrapArtifactProducer(), "memory");
    const operations = ["GetOrderPageByRegion", "GetOrderPageByShippingCustomer", "GetOrderPageByBillingCustomer", "GetCustomerPageByRegion"];

    expect(infra.filter(({ templateId }) => /transaction/.test(templateId))).toEqual(
      ["infra-persistence-transaction", "infra-persistence-transaction-test"].map((templateId) =>
        ({ templateId, model: TRANSACTION, outputVariables: { className: "PersistenceTransaction" } })),
    );
    expect(infra.filter(({ templateId }) => templateId === "infra-persistence-relationship-guard-test").map(({ outputVariables }) => outputVariables))
      .toEqual(operations.map((operation) => ({
        featureName: operation.startsWith("GetOrder") ? "Orders" : "Customers",
        className: `${operation}GuardTests`,
      })));
    expect(infra.find(({ templateId }) => templateId === "infra-persistence-relationship-guard-test")?.model)
      .toHaveProperty("namespaces", entityOf("Order").namespaces);
    const httpTests = bootstrap.filter(({ templateId }) => templateId === "bootstrap-relationship-rule-test");
    expect(httpTests.map(({ outputVariables }) => outputVariables)).toEqual(operations.map((operation) => ({ className: `${operation}HttpRuleTests` })));
    expect(httpTests[0]?.model).toMatchObject({
      testNamespace: "Io.Example.Sales.IntegrationTest.Bootstrap.Commons",
      rootNamespace: "Io.Example.Sales.Bootstrap",
    });
  });

  it("give every provider test its fixture, empty for a plain provider", () => {
    const fixtureOf = (className: string): unknown =>
      (produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "memory")
        .find(({ outputVariables }) => outputVariables.className === className)?.model as { readonly testGuards: unknown }).testGuards;

    expect(fixtureOf("CreateOrderProviderTests")).toEqual(entityOf("Order").guards?.tests);
    expect(fixtureOf("CreateNoteProviderTests")).toEqual({
      parentStores: [],
      writeUsings: [],
      writeArguments: "",
      deleteUsings: [],
      deleteArguments: "",
    });
  });

  it("apply when the transformer is called without a persistence option, as with memory", () => {
    expect(new DotNetApplicationTransformer().transform(diamond)).toEqual(transform(diamond, "memory"));
  });

  it("add, in efcore, the race tests on PostgreSQL and the database they share", () => {
    const efcore = [
      ...produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "efcore"),
      ...produce(new DotNetCleanArchitectureBootstrapArtifactProducer(), "efcore"),
    ];
    const classesOf = (templateId: string): readonly (string | undefined)[] =>
      efcore.filter((invocation) => invocation.templateId === templateId).map(({ outputVariables }) => outputVariables.className);
    const operations = ["GetOrderPageByRegion", "GetOrderPageByShippingCustomer", "GetOrderPageByBillingCustomer", "GetCustomerPageByRegion"];

    expect(classesOf("infra-persistence-efcore-transaction")).toEqual(["PersistenceTransaction"]);
    expect(classesOf("infra-persistence-efcore-transaction-test")).toEqual(["PersistenceTransaction"]);
    expect(classesOf("infra-persistence-efcore-relationship-guard-test")).toEqual(operations.map((operation) => `${operation}GuardTests`));
    expect(classesOf("infra-persistence-efcore-relationship-race-test")).toEqual(operations.map((operation) => `${operation}RaceTests`));
    expect(classesOf("bootstrap-relationship-rule-test")).toEqual(operations.map((operation) => `${operation}HttpRuleTests`));
    expect(efcore.filter(({ templateId }) => templateId === "infra-persistence-efcore-race-database")).toHaveLength(1);
  });

  const modelOf = (producer: GenerationArtifactProducer, templateId: string, className: string | undefined, persistence: PersistenceOption, application?: ApplicationModel): unknown =>
    produce(producer, persistence, application).find((invocation) =>
      invocation.templateId === templateId && invocation.outputVariables.className === className)?.model;

  it("lock a row by its table and key, with the comparison and the parameter its type needs", () => {
    const moment: Entity = { name: "Moment", attributes: [{ ...id, name: "takenAt", type: "datetime" }] };
    const rowLockOf = (repository: string) => (modelOf(
      new DotNetCleanArchitectureInfraPersistenceArtifactProducer(),
      "infra-persistence-efcore-repository",
      repository,
      "efcore",
      applicationOf(order, customer, region, moment),
    ) as { readonly rowLock: unknown }).rowLock;

    expect(rowLockOf("OrderRepository")).toEqual({ table: "orders", column: "Id", parameter: "id", order: "" });
    expect(rowLockOf("RegionRepository")).toEqual({ table: "regions", column: "Code", parameter: "id", order: "StringComparer.Ordinal" });
    expect(rowLockOf("MomentRepository")).toEqual({ table: "moments", column: "TakenAt", parameter: "id.UtcDateTime", order: "" });
  });

  it("give the efcore tests a database that knows the transaction and the ancestors of each entity", () => {
    const infra = new DotNetCleanArchitectureInfraPersistenceArtifactProducer();
    const reference = {
      efCoreDbContextNamespace: "Io.Example.Sales.Infra.Persistence.Database",
      efCoreDbContextType: "ApplicationDbContext",
      testDatabaseNamespace: "Io.Example.Sales.IntegrationTest.Infra.Persistence.Commons",
    };
    const database = modelOf(infra, "infra-persistence-efcore-test-database", undefined, "efcore") as {
      readonly seeds: readonly { readonly typeName: string; readonly records: readonly unknown[] }[];
    };

    expect(database).toMatchObject({
      transactions: [TRANSACTION],
      seedUsings: [`${INFRA}.Regions.Models`, `${INFRA}.Customers.Models`],
    });
    expect(database.seeds.map(({ typeName, records }) => [typeName, records.length])).toEqual([["Order", 4], ["Customer", 2]]);
    expect(modelOf(infra, "infra-persistence-efcore-test-database", undefined, "efcore", applicationOf(note)))
      .toMatchObject({ transactions: [], seedUsings: [], seeds: [] });
    expect(["Order", "Region", "Note"].map((typeName) =>
      (modelOf(infra, "infra-persistence-create-provider-test", `Create${typeName}ProviderTests`, "efcore") as { readonly databaseInitializer: string }).databaseInitializer))
      .toEqual(["InitializeWithParentsOfOrderAsync", "InitializeAsync", "InitializeAsync"]);
    expect(modelOf(infra, "infra-persistence-efcore-transaction", "PersistenceTransaction", "efcore")).toEqual({ ...TRANSACTION, ...reference });
    expect(modelOf(infra, "infra-persistence-efcore-relationship-race-test", "GetOrderPageByRegionRaceTests", "efcore")).toMatchObject({
      ...reference,
      parent: { coreModelsNamespace: "Io.Example.Sales.Core.Domains.Regions.Models", modelsNamespace: `${INFRA}.Regions.Models` },
    });
    expect(modelOf(infra, "infra-persistence-relationship-guard-test", "GetOrderPageByRegionGuardTests", "memory")).not.toHaveProperty("efCoreDbContextType");
  });

  it("give the PostgreSQL database of the race tests a clock only in an audited application", () => {
    const clocksOf = (application: ApplicationModel): unknown => (modelOf(
      new DotNetCleanArchitectureInfraPersistenceArtifactProducer(),
      "infra-persistence-efcore-race-database",
      undefined,
      "efcore",
      application,
    ) as { readonly clockNamespaces: unknown }).clockNamespaces;
    const second: Entity = { name: "Second", audited: true, attributes: [id] };

    expect(clocksOf(applicationOf(order, customer, region, second))).toEqual(["Io.Example.Sales.Core.Commons.Time"]);
    expect(clocksOf(applicationOf({ ...customer, audited: false }, region))).toEqual([]);
  });

  it("start the application of the HTTP tests on the persistence it was generated with", () => {
    const factoryOf = (persistence: PersistenceOption): unknown => (modelOf(
      new DotNetCleanArchitectureBootstrapArtifactProducer(),
      "bootstrap-relationship-rule-test",
      "GetOrderPageByRegionHttpRuleTests",
      persistence,
    ) as { readonly webApplicationFactory: unknown }).webApplicationFactory;

    expect(factoryOf("memory")).toBe("WebApplicationFactory<Program>");
    expect(factoryOf("efcore")).toBe("EfCoreWebApplicationFactory");
  });

  it("add a PostgreSQL server to the workflow only where race tests need one", () => {
    const workflowOf = (persistence: PersistenceOption, application: ApplicationModel) =>
      produce(new DotNetCleanArchitectureBuildArtifactProducer(), persistence, application)
        .find(({ templateId }) => templateId.startsWith("build-github-actions-dotnet-ci"))?.model;
    const plain = "dotnet test --solution orders.slnx --no-build --no-restore --no-ansi --configuration Release";

    expect(workflowOf("efcore", diamond)).toMatchObject({
      testCommand: `${plain} --fail-skips on`,
      raceDatabases: [{
        image: "postgres:18-alpine",
        username: "test",
        password: "test",
        port: 5432,
        healthcheckCommand: "pg_isready -h 127.0.0.1 -U test",
        connectionVariable: "POSTGRES_TEST_CONNECTION",
        connection: "Host=127.0.0.1;Port=${{ job.services.postgres.ports['5432'] }};Username=test;Password=test",
      }],
    });
    // A parent with a boolean identifier has no third record to delete, so its relationship has no race test.
    const switched: Entity = { name: "Switch", attributes: [{ ...id, type: "boolean" }] };
    const withoutRaces = applicationOf({ name: "Order", attributes: [id], relationships: [relation("switch", switched)] }, switched);
    for (const [persistence, application] of [["memory", diamond], ["efcore", applicationOf(note)], ["efcore", withoutRaces]] as const) {
      expect(workflowOf(persistence, application)).toHaveProperty("testCommand", plain);
      expect(workflowOf(persistence, application)).not.toHaveProperty("raceDatabases");
    }
  });

  it("are absent from both options when no entity has a relationship", () => {
    for (const persistence of ["memory", "efcore"] as const) {
      const invocations = [
        ...produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), persistence, applicationOf(note)),
        ...produce(new DotNetCleanArchitectureBootstrapArtifactProducer(), persistence, applicationOf(note)),
      ];

      expect(invocations.filter(({ templateId }) => /guard|transaction|rule|race|postgresql/.test(templateId)), persistence).toEqual([]);
      expect(JSON.stringify(invocations.map(({ model }) => model)), persistence).not.toMatch(/PersistenceTransaction|ExistsActiveBy/);
    }
  });
});
