import { describe, expect, it } from "vitest";
import { generateDotNetRelationships, type DotNetPersistence } from "../support/DotNetRelationshipOverlay.js";

const CORE = "src/main/Core/Domains";
const WEB_API = "src/main/EntryPoint.WebApi/Domains";

const EXAMPLE = "examples/customer-order-service/model.yaml";
const RICH = "tests/fixtures/dotnet-relationships-rich-model.yaml";
const STRINGS = "tests/fixtures/dotnet-relationships-strings-model.yaml";
const AUDITED = "tests/fixtures/dotnet-relationships-audited-model.yaml";

/** The seven files one relationship adds, as the operation that names them and the feature of the child. */
function relationshipFiles(operation: string, feature: string): readonly string[] {
  return [
    `${CORE}/${feature}/Queries/${operation}Query.cs`,
    `${CORE}/${feature}/Queries/${operation}QueryValidator.cs`,
    `${CORE}/${feature}/UseCases/I${operation}UseCase.cs`,
    `${CORE}/${feature}/UseCases/${operation}UseCase.cs`,
    `src/test/UnitTest.Core/Domains/${feature}/UseCases/${operation}UseCaseTests.cs`,
    `src/test/IntegrationTest.EntryPoint.WebApi/Domains/${feature}/EntryPoints/${operation}EndpointTests.cs`,
    `src/test/IntegrationTest.Bootstrap/Commons/${operation}HttpTests.cs`,
  ];
}

function contentOf(files: ReadonlyMap<string, string>, path: string): string {
  const content = files.get(path);
  if (content === undefined) throw new Error(`${path} was not generated.`);

  return content;
}

/**
 * The .NET relationship contract (ADR-134) before the profile declares the capability. There is
 * no golden until milestone 8.26: the native gate of `dotnet-generated-project.smoke.test.ts`
 * builds and tests this output, and this suite pins its files and the decisions a reader sees.
 */
describe(".NET relationships", () => {
  it.each<[string, DotNetPersistence, number, readonly (readonly [string, string])[]]>([
    [EXAMPLE, "memory", 250, [["GetOrderPageByCustomer", "Orders"]]],
    [EXAMPLE, "efcore", 253, [["GetOrderPageByCustomer", "Orders"]]],
    [RICH, "memory", 454, [
      ["GetCustomerPageByRegion", "Customers"],
      ["GetOrderPageByBillingCustomer", "Orders"],
      ["GetOrderPageByShippingCustomer", "Orders"],
      ["GetOrderPageByWarehouse", "Orders"],
    ]],
    [RICH, "efcore", 457, [
      ["GetCustomerPageByRegion", "Customers"],
      ["GetOrderPageByBillingCustomer", "Orders"],
      ["GetOrderPageByShippingCustomer", "Orders"],
      ["GetOrderPageByWarehouse", "Orders"],
    ]],
    [STRINGS, "memory", 250, [["GetCityPageByShipTo", "Cities"]]],
    [STRINGS, "efcore", 253, [["GetCityPageByShipTo", "Cities"]]],
    [AUDITED, "memory", 253, [["GetTicketPageByProject", "Tickets"]]],
    [AUDITED, "efcore", 256, [["GetTicketPageByProject", "Tickets"]]],
  ])("generates %s with %s: %i files, seven of them per relationship", async (model, persistence, count, relationships) => {
    const files = await generateDotNetRelationships(model, persistence);

    expect(files.size).toBe(count);
    expect([...files.keys()].filter((path) => /PageBy/.test(path)).sort())
      .toEqual(relationships.flatMap(([operation, feature]) => relationshipFiles(operation, feature)).sort());
  });

  it("carries the foreign key in the contract and leaves it out of the tombstone and of the REST filter and sort", async () => {
    const files = await generateDotNetRelationships(EXAMPLE, "memory");
    const presenter = contentOf(files, `${WEB_API}/Orders/Presenters/OrderPresenter.cs`);

    expect(contentOf(files, `${CORE}/Orders/Models/Order.cs`)).toContain("public required Guid CustomerId { get; init; }");
    expect(contentOf(files, `${CORE}/Orders/Commands/PatchOrderCommand.cs`)).toContain("CustomerIdProvided");
    for (const type of ["CreateOrderRequest", "UpdateOrderRequest", "PatchOrderRequest", "OrderResponse"]) {
      expect(contentOf(files, `${WEB_API}/Orders/Models/${type}.cs`), type).toContain('[JsonPropertyName("customerId")]');
    }
    for (const path of [`${CORE}/Orders/Models/OrderTombstone.cs`, `${WEB_API}/Orders/Models/OrderTombstoneResponse.cs`]) {
      expect(contentOf(files, path), path).not.toMatch(/customerId/i);
    }
    expect(presenter).not.toContain('new("customerId"');
    expect(contentOf(files, `${CORE}/Orders/Queries/GetOrderPageQueryValidator.cs`)).toMatch(/FilterFields = new\(\["id", "total", "status", "customerId"\]/);
    expect(contentOf(files, `${CORE}/Orders/Queries/GetOrderPageQueryValidator.cs`)).toMatch(/SortFields = new\(\["id", "total", "status"\]/);
    expect(contentOf(files, `${CORE}/Orders/Queries/GetDeletedOrderPageQueryValidator.cs`)).not.toContain("customerId");
  });

  it("reads the parent before the page, and puts the parent condition after those of the caller", async () => {
    const useCase = contentOf(
      await generateDotNetRelationships(EXAMPLE, "memory"),
      `${CORE}/Orders/UseCases/GetOrderPageByCustomerUseCase.cs`,
    );
    const steps = [
      "GetOrderPageByCustomerQueryValidator.Validate(query);",
      "await getParentUseCase.ExecuteAsync(new GetCustomerByIdQuery { Id = query.CustomerId }, cancellationToken);",
      "[.. (query.Filter ?? FilterExpression.Empty).Conditions, ofParent]",
      "return await getPageUseCase.ExecuteAsync(pageQuery, cancellationToken);",
    ].map((text) => useCase.indexOf(text));

    expect(steps).not.toContain(-1);
    expect(steps).toEqual([...steps].sort((left, right) => left - right));
  });

  it("serves each sub-resource on its own route, qualified only when two relationships share the parent", async () => {
    const endpoints = contentOf(
      await generateDotNetRelationships(RICH, "memory"),
      `${WEB_API}/Orders/EntryPoints/OrderEndpoints.cs`,
    );

    expect([...endpoints.matchAll(/endpoints\.MapGroup\("([^"]+)"\)/g)].map((match) => match[1])).toEqual([
      "/orders",
      "/customers/{id}/relationships/billing-customer/orders",
      "/customers/{id}/relationships/shipping-customer/orders",
      "/warehouses/{id}/orders",
    ]);
  });

  it("translates the required foreign key in both locales and adds no message without a producer", async () => {
    const catalog = contentOf(
      await generateDotNetRelationships(EXAMPLE, "memory"),
      "src/main/EntryPoint.WebApi/Commons/Localization/MessageCatalog.cs",
    );

    expect([...catalog.matchAll(/\["order\.customer[^"]*"\] = "([^"]+)"/g)].map((match) => match[1]))
      .toEqual(["customerId is required.", "O campo customerId é obrigatório."]);
    expect(catalog).not.toMatch(/deleted"|has-/);
  });

  it("stores every parent before the child in the HTTP tests, so none relies on a missing parent check", async () => {
    const tests = contentOf(
      await generateDotNetRelationships(RICH, "memory"),
      "src/test/IntegrationTest.Bootstrap/Commons/CompositionRootTests.cs",
    );
    const orderTest = tests.slice(tests.indexOf("CreatesOrderThenReadsItBack"));
    const stored = [...orderTest.slice(0, orderTest.indexOf('PostAsync("/orders"')).matchAll(/StoreAsync\(client, "([^"]+)"/g)]
      .map((match) => match[1]);

    expect(stored).toEqual(["/regions", "/regions", "/customers", "/customers", "/warehouses", "/warehouses"]);
  });

  it("generates byte-identical output twice", async () => {
    expect([...await generateDotNetRelationships(RICH, "efcore")]).toEqual([...await generateDotNetRelationships(RICH, "efcore")]);
  });
});
