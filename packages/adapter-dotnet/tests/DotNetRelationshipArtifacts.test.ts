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
import { DotNetCleanArchitectureCoreArtifactProducer } from "../src/generation/DotNetCleanArchitectureCoreArtifactProducer.js";
import { DotNetCleanArchitectureInfraPersistenceArtifactProducer } from "../src/generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";
import { DotNetCleanArchitectureWebApiArtifactProducer } from "../src/generation/DotNetCleanArchitectureWebApiArtifactProducer.js";
import type { DotNetApplicationTemplateModel, DotNetEntityTemplateModel } from "../src/model/DotNetTemplateModels.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const FIRST = "00000000-0000-4000-8000-000000000001";
const SECOND = "00000000-0000-4000-8000-000000000002";
const FIRST_GUID = `new Guid("${FIRST}")`;
const SECOND_GUID = `new Guid("${SECOND}")`;

const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };

function relation(name: string, target: Entity, required: boolean): Relationship {
  return { name, target, cardinality: "many-to-one", required, onDelete: "restrict" };
}

const region: Entity = { name: "Region", attributes: [{ ...id, name: "code", type: "string" }] };
const customer: Entity = { name: "Customer", attributes: [id], relationships: [relation("region", region, false)] };
const order: Entity = {
  name: "Order",
  attributes: [id, { name: "total", type: "decimal", required: true, identifier: false }],
  relationships: [relation("billingCustomer", customer, true), relation("shippingCustomer", customer, false)],
};

/** The child is declared before its parents, so nothing can depend on the declaration order. */
const application: ApplicationModel = {
  schemaVersion: "1.1",
  name: "orders",
  namespace: "io.example.sales",
  entities: [order, customer, region],
};

function transform(...entities: Entity[]): DotNetApplicationTemplateModel {
  return new DotNetApplicationTransformer().transform(entities.length === 0 ? application : { ...application, entities });
}

function entityOf(model: DotNetApplicationTemplateModel, typeName: string): DotNetEntityTemplateModel {
  return model.entities.find((entity) => entity.typeName === typeName) as DotNetEntityTemplateModel;
}

const REGION_STEPS = [
  { route: "/regions", body: '{"code":"sample"}' },
  { route: "/regions", body: '{"code":"sample-2"}' },
];
const CUSTOMER_STEPS = [
  { route: "/customers", body: `{"id":"${FIRST}","regionId":"sample"}` },
  { route: "/customers", body: `{"id":"${SECOND}","regionId":"sample-2"}` },
];

describe("foreign key of a relationship", () => {
  it("is a member after the attributes, typed by the identifier of the target", () => {
    const { properties } = entityOf(transform(), "Order");

    expect(properties.map(({ name, type, jsonName, primitiveType, modifiers }) => [name, type, jsonName, primitiveType, modifiers])).toEqual([
      ["Id", "Guid", "id", "uuid", "public required"],
      ["Total", "decimal", "total", "decimal", "public required"],
      ["BillingCustomerId", "Guid", "billingCustomerId", "uuid", "public required"],
      ["ShippingCustomerId", "Guid?", "shippingCustomerId", "uuid", "public"],
    ]);
    expect(entityOf(transform(), "Customer").properties[1]).toMatchObject({ name: "RegionId", type: "string?", primitiveType: "string" });
  });

  it("takes the first sample, and the second one for every other relationship, so a swap is noticed", () => {
    const entity = entityOf(transform(), "Order");

    expect(entity.sampleInitializers.slice(2)).toEqual([
      { name: "BillingCustomerId", value: FIRST_GUID },
      { name: "ShippingCustomerId", value: SECOND_GUID },
    ]);
    expect(entity.updatedInitializers).toEqual([
      { name: "Id", value: FIRST_GUID },
      { name: "Total", value: "2.5m" },
      { name: "BillingCustomerId", value: SECOND_GUID },
      { name: "ShippingCustomerId", value: FIRST_GUID },
    ]);
    expect(entity.page.secondSampleInitializers.slice(2)).toEqual([
      { name: "BillingCustomerId", value: SECOND_GUID },
      { name: "ShippingCustomerId", value: FIRST_GUID },
    ]);
    expect(entity.web.sampleBody).toBe(`{"id":"${FIRST}","total":1.5,"billingCustomerId":"${FIRST}","shippingCustomerId":"${SECOND}"}`);
  });

  it("is required by its JSON name on create, update and PATCH when the relationship is required", () => {
    const entity = entityOf(transform(), "Order");
    const required = {
      field: "billingCustomerId",
      messageKey: "order.billingCustomerId.required",
      defaultMessage: "billingCustomerId is required.",
    };

    expect(entity.createViolations.slice(2)).toEqual([{ condition: "command.BillingCustomerId is null", ...required }]);
    expect(entity.updateViolations.slice(2)).toEqual([{ condition: "command.BillingCustomerId is null", ...required }]);
    expect(entity.patchViolations.slice(2)).toEqual([
      { condition: "command.BillingCustomerIdProvided && command.BillingCustomerId is null", ...required },
      {
        condition: "!(command.TotalProvided || command.BillingCustomerIdProvided || command.ShippingCustomerIdProvided)",
        field: "command",
        messageKey: "common.patch.field.required",
        defaultMessage: "At least one field must be provided.",
      },
    ]);
    expect(entity.createMissingValueTests.map(({ methodName }) => methodName)).toEqual([
      "RejectsAMissingId",
      "RejectsAMissingTotal",
      "RejectsAMissingBillingCustomerId",
    ]);
    expect(entity.createMissingValueTests[2]?.initializers).toEqual([
      { name: "Id", value: FIRST_GUID },
      { name: "Total", value: "1.5m" },
      { name: "BillingCustomerId", value: "null" },
      { name: "ShippingCustomerId", value: SECOND_GUID },
    ]);
  });

  it("is cleared by a PATCH that sends null only when the relationship is optional", () => {
    expect(entityOf(transform(), "Order").web.patchClearTests).toEqual([{
      requestBody: '{"shippingCustomerId":null}',
      responseBody: `{"id":"${FIRST}","total":1.5,"billingCustomerId":"${FIRST}","shippingCustomerId":null}`,
    }]);
  });

  it("is left out of the tombstone", () => {
    const entity = entityOf(transform(), "Order");

    expect(entity.tombstoneProperties.map(({ name }) => name)).toEqual(["Id", "Total"]);
    expect(entity.tombstoneInitializers).toEqual([{ name: "Id", value: FIRST_GUID }, { name: "Total", value: "1.5m" }]);
    expect(entity.web.sampleTombstoneBody).toBe(`{"id":"${FIRST}","total":1.5,"deletedAt":"2024-01-01T00:00:00+00:00"}`);
    expect(entity.web.sampleTombstonePageBody).toBe(
      `{"items":[{"id":"${FIRST}","total":1.5,"deletedAt":"2024-01-01T00:00:00+00:00"}],"page":0,"size":20,"totalItems":1,"totalPages":1}`,
    );
  });

  it("is a filter field of the page query and the repository, and neither filtered nor sorted by over REST", () => {
    const { page } = entityOf(transform(), "Order");

    expect(page.queryFilterFieldNamesLiteral).toBe('"id", "total", "billingCustomerId", "shippingCustomerId"');
    expect(page.persistenceFields).toEqual([
      { name: "id", property: "Id", orderExpression: "value.Id" },
      { name: "total", property: "Total", orderExpression: "value.Total" },
      { name: "billingCustomerId", property: "BillingCustomerId", orderExpression: "value.BillingCustomerId" },
      { name: "shippingCustomerId", property: "ShippingCustomerId", orderExpression: "value.ShippingCustomerId" },
    ]);
    expect(page.ordersText).toBe(false);
    expect(page.filterFields.map(({ name }) => name)).toEqual(["id", "total"]);
    expect(page.filterFieldNamesLiteral).toBe('"id", "total"');
    expect(page.sortFieldNamesLiteral).toBe('"id", "total"');
    expect(page.attributeSortTests.map(({ field }) => field)).toEqual(["id", "total"]);
    expect(page.unexposedFieldTests).toEqual([
      { methodName: "RejectsAFilterAndASortOnBillingCustomerId", field: "billingCustomerId", text: FIRST },
      { methodName: "RejectsAFilterAndASortOnShippingCustomerId", field: "shippingCustomerId", text: SECOND },
    ]);
  });

  it("fills the entities of the sort and uniqueness tests, which must set every required member", () => {
    const code: Attribute = { name: "code", type: "string", required: true, identifier: false, unique: true };
    const note: Attribute = { name: "note", type: "string", required: false, identifier: false };
    const child: Entity = { name: "Order", attributes: [id, code, note], relationships: [relation("customer", customer, true)] };
    const entity = entityOf(transform(child, customer, region), "Order");
    const scenarios = JSON.stringify(entity.uniqueness);

    expect(entity.page.tieSortTests[0]?.tiedInitializers.at(-1)).toEqual({ name: "CustomerId", value: SECOND_GUID });
    expect(entity.page.nullSortTests[0]?.absentInitializers.at(-1)).toEqual({ name: "CustomerId", value: FIRST_GUID });
    expect(scenarios).toContain('"name":"CustomerId"');
    expect(scenarios).toContain(`\\"customerId\\":\\"${SECOND}\\"`);
  });

  it("adds the date converter to the requests of an entity whose only date and time is its foreign key", () => {
    const slot: Entity = { name: "Slot", attributes: [{ ...id, name: "startsAt", type: "datetime" }] };
    const booking: Entity = { name: "Booking", attributes: [id], relationships: [relation("slot", slot, true)] };
    const entity = entityOf(transform(booking, slot), "Booking");

    expect(entity.web.requestUsings).toEqual([entity.namespaces.webApiCommonsPresenters]);
  });

  it("has its message in both locales, by its JSON name", () => {
    const { localization } = transform().webApi;
    const messages = localization.catalogs.map(({ tag, entries }) =>
      [tag, entries.filter(({ key }) => key.includes("CustomerId")).map(({ text }) => text)]);

    expect(messages).toEqual([
      ["en", ["billingCustomerId is required."]],
      ["pt-BR", ["O campo billingCustomerId é obrigatório."]],
    ]);
    expect(entityOf(transform(), "Order").web.localized.missingFields).toContain('"billingCustomerId|O campo billingCustomerId é obrigatório."');
  });
});

describe("parent steps", () => {
  it("store both samples of every ancestor, each after its own ancestors and once only", () => {
    const model = transform();

    expect(entityOf(model, "Order").parentSteps).toEqual([...REGION_STEPS, ...CUSTOMER_STEPS]);
    expect(entityOf(model, "Customer").parentSteps).toEqual(REGION_STEPS);
    expect(entityOf(model, "Region").parentSteps).toEqual([]);
    expect(model.bootstrap.entities.map(({ parentSteps }) => parentSteps.length)).toEqual([4, 2, 0]);
  });

  it("are announced to the tests only when an entity needs them", () => {
    expect(transform().bootstrap.hasParentSteps).toBe(true);
    expect(transform(region).bootstrap.hasParentSteps).toBe(false);
  });
});

describe("records of one parent", () => {
  it("prepares everything the Core types, the endpoint and the tests of a required relationship render", () => {
    const model = transform();
    const child = entityOf(model, "Order");
    const parent = entityOf(model, "Customer");

    expect(child.subResources[0]).toEqual({
      typeName: "Order",
      childNames: child.names,
      namespaces: child.namespaces,
      names: {
        query: "GetOrderPageByBillingCustomerQuery",
        queryValidator: "GetOrderPageByBillingCustomerQueryValidator",
        useCaseInterface: "IGetOrderPageByBillingCustomerUseCase",
        useCase: "GetOrderPageByBillingCustomerUseCase",
        useCaseTests: "GetOrderPageByBillingCustomerUseCaseTests",
        endpointTests: "GetOrderPageByBillingCustomerEndpointTests",
        relationshipTests: "GetOrderPageByBillingCustomerHttpTests",
      },
      route: "/customers/{id}/relationships/billing-customer/orders",
      tag: "orders",
      operationName: "GetOrderPageByBillingCustomer",
      handlerName: "GetPageByBillingCustomerAsync",
      presenterMethod: "ToPageByBillingCustomerQuery",
      childRoute: "/orders",
      mapMethodName: "MapOrderEndpoints",
      childParentSteps: [...REGION_STEPS, ...CUSTOMER_STEPS],
      invalidRequestMessage: "Invalid request.",
      invalidValueMessage: "Invalid value.",
      property: "BillingCustomerId",
      field: "billingCustomerId",
      inputType: "Guid?",
      queryValue: "query.BillingCustomerId!.Value",
      violations: [{
        condition: "query.BillingCustomerId is null",
        field: "billingCustomerId",
        messageKey: "common.identifier.required",
        defaultMessage: "Identifier is required.",
      }],
      validationMessageKey: "common.error.invalid-request",
      paging: child.page.paging,
      sampleValue: FIRST_GUID,
      samplePath: `/customers/${FIRST}/relationships/billing-customer/orders`,
      otherSamplePath: `/customers/${SECOND}/relationships/billing-customer/orders`,
      malformedIdentifierTests: [{ path: "/customers/rejected-value/relationships/billing-customer/orders", field: "id" }],
      parent: {
        typeName: "Customer",
        names: parent.names,
        namespaces: parent.namespaces,
        identifierName: "Id",
        sampleInitializers: [{ name: "Id", value: FIRST_GUID }, { name: "RegionId", value: '"sample"' }],
        notFoundKey: "customer.not-found",
        notFoundMessage: "Customer was not found.",
        path: `/customers/${FIRST}`,
        steps: [...REGION_STEPS, CUSTOMER_STEPS[0]],
      },
      childSampleBody: `{"id":"${FIRST}","total":1.5,"billingCustomerId":"${FIRST}","shippingCustomerId":"${SECOND}"}`,
      childSecondBody: `{"id":"${SECOND}","total":2.5,"billingCustomerId":"${SECOND}","shippingCustomerId":"${FIRST}"}`,
      childIdentifierJsonName: "id",
      childPath: `/orders/${FIRST}`,
      childSampleText: FIRST,
      childSecondText: SECOND,
      movedPatchBody: `{"billingCustomerId":"${SECOND}"}`,
      nullPatchBody: '{"billingCustomerId":null}',
      clearTests: [],
      rejectNullTests: [{ methodName: "RejectsAPatchThatRemovesARequiredParent", message: "billingCustomerId is required." }],
    });
  });

  it("follows the second sample of the parent for the second relationship, and may clear an optional one", () => {
    expect(entityOf(transform(), "Order").subResources[1]).toMatchObject({
      route: "/customers/{id}/relationships/shipping-customer/orders",
      sampleValue: SECOND_GUID,
      samplePath: `/customers/${SECOND}/relationships/shipping-customer/orders`,
      otherSamplePath: `/customers/${FIRST}/relationships/shipping-customer/orders`,
      movedPatchBody: `{"shippingCustomerId":"${FIRST}"}`,
      parent: {
        sampleInitializers: [{ name: "Id", value: SECOND_GUID }, { name: "RegionId", value: '"sample-2"' }],
        path: `/customers/${SECOND}`,
        steps: [...REGION_STEPS, CUSTOMER_STEPS[1]],
      },
      clearTests: [{ methodName: "RemovesTheParentWhenAPatchSendsNull" }],
      rejectNullTests: [],
    });
  });

  it("reads a text identifier as it is: blank is missing and nothing is malformed", () => {
    expect(entityOf(transform(), "Customer").subResources).toMatchObject([{
      route: "/regions/{id}/customers",
      inputType: "string?",
      queryValue: "query.RegionId!",
      violations: [{ condition: "string.IsNullOrWhiteSpace(query.RegionId)" }],
      samplePath: "/regions/sample/customers",
      malformedIdentifierTests: [],
      parent: { identifierName: "Code", path: "/regions/sample", steps: [REGION_STEPS[0]] },
    }]);
  });

  it("names a malformed parent identifier as the parent's own route does", () => {
    const account: Entity = { name: "Account", attributes: [{ ...id, name: "number", type: "int64" }] };
    const card: Entity = { name: "Card", attributes: [{ ...id, name: "code", type: "string" }], relationships: [relation("account", account, true)] };

    expect(entityOf(transform(account, card), "Card").subResources[0]).toMatchObject({
      malformedIdentifierTests: [{ path: "/accounts/rejected-value/cards", field: "number" }],
      childIdentifierJsonName: "code",
      childPath: "/cards/sample",
    });
  });

  it("is composed, asserted as a singleton and served after the routes of its child", () => {
    const { bootstrap } = transform();

    expect(bootstrap.coreRegistrations.map((registration) => JSON.stringify(registration)).filter((text) => text.includes("PageBy")))
      .toHaveLength(3);
    expect(bootstrap.entities[0]?.singletonAssertions.slice(-2)).toEqual([
      { service: "IGetOrderPageByBillingCustomerUseCase", implementation: "GetOrderPageByBillingCustomerUseCase" },
      { service: "IGetOrderPageByShippingCustomerUseCase", implementation: "GetOrderPageByShippingCustomerUseCase" },
    ]);
    expect(bootstrap.entities[0]?.subResources).toEqual([
      { operationName: "GetOrderPageByBillingCustomer", route: "/customers/{id}/relationships/billing-customer/orders" },
      { operationName: "GetOrderPageByShippingCustomer", route: "/customers/{id}/relationships/shipping-customer/orders" },
    ]);
    expect(bootstrap.openApiPathsLiteral).toContain(
      '"/orders/{id}", "/customers/{id}/relationships/billing-customer/orders", "/customers/{id}/relationships/shipping-customer/orders", "/customers"',
    );
  });

  it("is listed in the README", () => {
    const readme = new DotNetApplicationTransformer().transformReadme(application, {
      sdkVersion: "10.0.115",
      targetFramework: "net10.0",
      languageVersion: "14",
      moduleIds: ["build", "core", "infra-persistence", "web-api", "bootstrap"],
      persistence: "memory",
    });

    expect(JSON.stringify(readme.api)).toContain(JSON.stringify({
      operationName: "GetCustomerPageByRegion",
      method: "GET",
      path: "/regions/{id}/customers",
      purpose: "List, filter, sort and page the records of one Region",
    }));
  });
});

describe("artifacts of a relationship", () => {
  function produce(producer: GenerationArtifactProducer, persistence: "memory" | "efcore" = "memory"): ReturnType<GenerationArtifactProducer["produce"]> {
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

  function relationshipArtifacts(producer: GenerationArtifactProducer): readonly (readonly [string, unknown])[] {
    return produce(producer)
      .filter(({ templateId }) => /by-parent|relationship/.test(templateId))
      .map(({ templateId, outputVariables }) => [templateId, outputVariables]);
  }

  it("are four Core types and one Core test in the feature of the child", () => {
    const artifacts = relationshipArtifacts(new DotNetCleanArchitectureCoreArtifactProducer());

    expect(artifacts).toHaveLength(15);
    expect(artifacts.slice(8, 12)).toEqual([
      ["core-get-page-by-parent-query", { featureName: "Customers", className: "GetCustomerPageByRegionQuery" }],
      ["core-get-page-by-parent-query-validator", { featureName: "Customers", className: "GetCustomerPageByRegionQueryValidator" }],
      ["core-get-page-by-parent-use-case-interface", { featureName: "Customers", className: "IGetCustomerPageByRegionUseCase" }],
      ["core-get-page-by-parent-use-case", { featureName: "Customers", className: "GetCustomerPageByRegionUseCase" }],
    ]);
    expect(artifacts.slice(12).map(([, variables]) => variables)).toEqual([
      { featureName: "Orders", className: "GetOrderPageByBillingCustomerUseCaseTests" },
      { featureName: "Orders", className: "GetOrderPageByShippingCustomerUseCaseTests" },
      { featureName: "Customers", className: "GetCustomerPageByRegionUseCaseTests" },
    ]);
  });

  it("are one endpoint test in the feature of the child", () => {
    expect(relationshipArtifacts(new DotNetCleanArchitectureWebApiArtifactProducer())).toEqual([
      ["web-api-get-page-by-parent-endpoint-test", { featureName: "Orders", className: "GetOrderPageByBillingCustomerEndpointTests" }],
      ["web-api-get-page-by-parent-endpoint-test", { featureName: "Orders", className: "GetOrderPageByShippingCustomerEndpointTests" }],
      ["web-api-get-page-by-parent-endpoint-test", { featureName: "Customers", className: "GetCustomerPageByRegionEndpointTests" }],
    ]);
  });

  it.each([
    ["memory", "WebApplicationFactory<Program>"],
    ["efcore", "EfCoreWebApplicationFactory"],
  ] as const)("are one HTTP test over the composed %s application", (persistence, webApplicationFactory) => {
    const tests = produce(new DotNetCleanArchitectureBootstrapArtifactProducer(), persistence)
      .filter(({ templateId }) => templateId === "bootstrap-relationship-test");

    expect(tests.map(({ outputVariables }) => outputVariables)).toEqual([
      { className: "GetOrderPageByBillingCustomerHttpTests" },
      { className: "GetOrderPageByShippingCustomerHttpTests" },
      { className: "GetCustomerPageByRegionHttpTests" },
    ]);
    expect(tests[0]?.model).toMatchObject({
      testNamespace: "Io.Example.Sales.IntegrationTest.Bootstrap.Commons",
      rootNamespace: "Io.Example.Sales.Bootstrap",
      webApplicationFactory,
      operationName: "GetOrderPageByBillingCustomer",
    });
  });

  it("map the foreign key column by the type of the target's identifier", () => {
    const text = JSON.stringify(produce(new DotNetCleanArchitectureInfraPersistenceArtifactProducer(), "efcore").map(({ model }) => model));

    expect(text).toContain('{"name":"BillingCustomerId","primitiveType":"uuid","required":true,"unique":false}');
    expect(text).toContain('{"name":"ShippingCustomerId","primitiveType":"uuid","required":false,"unique":false}');
    expect(text).toContain('{"name":"RegionId","primitiveType":"string","required":false,"unique":false}');
  });
});
