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
import { DotNetCleanArchitectureInfraPersistenceArtifactProducer } from "../src/generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";
import type { DotNetEntityTemplateModel } from "../src/model/DotNetTemplateModels.js";
import { enforcesRelationships, type PersistenceOption } from "../src/options/PersistenceOption.js";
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

function entityOf(typeName: string, application: ApplicationModel = diamond): DotNetEntityTemplateModel {
  return transform(application).entities.find((entity) => entity.typeName === typeName) as DotNetEntityTemplateModel;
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
  it("enforces relationships in memory only", () => {
    expect(enforcesRelationships("memory")).toBe(true);
    expect(enforcesRelationships("efcore")).toBe(false);
  });

  it("leaves an entity without relationships, and an application without them, as they were", () => {
    expect(entityOf("Note")).not.toHaveProperty("guards");
    expect(entityOf("Note")).not.toHaveProperty("guardTests");
    expect(transform().infraPersistence.transaction).toEqual(TRANSACTION);
    expect(transform(applicationOf(note)).infraPersistence).not.toHaveProperty("transaction");
    expect(JSON.stringify(transform(applicationOf(note)).bootstrap)).not.toContain("Transaction");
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
    ["efcore with relationships, which 8.25 changes", diamond, "efcore", false],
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

  // Milestone 8.25 inverts this test: guards without row locks would look finished and still lose the race.
  it("are absent from efcore until 8.25 adds the row locks", () => {
    const invocations = [
      ...produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "efcore"),
      ...produce(new DotNetCleanArchitectureBootstrapArtifactProducer(), "efcore"),
    ];

    expect(invocations.filter(({ templateId }) => /guard|transaction|rule/.test(templateId))).toEqual([]);
    expect(JSON.stringify(invocations.map(({ model }) => model))).not.toMatch(/PersistenceTransaction|ExistsActiveBy/);
  });
});
