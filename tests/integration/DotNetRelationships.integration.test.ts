import { describe, expect, it } from "vitest";
import { generateDotNetRelationships, type DotNetPersistence } from "../support/DotNetRelationshipOverlay.js";

const CORE = "src/main/Core/Domains";
const WEB_API = "src/main/EntryPoint.WebApi/Domains";
const INFRA = "src/main/Infra.Persistence";
const INFRA_TEST = "src/test/IntegrationTest.Infra.Persistence";

const EXAMPLE = "examples/customer-order-service/model.yaml";
const RICH = "tests/fixtures/dotnet-relationships-rich-model.yaml";
const STRINGS = "tests/fixtures/dotnet-relationships-strings-model.yaml";
const AUDITED = "tests/fixtures/dotnet-relationships-audited-model.yaml";

/** The files one relationship adds, as the operation that names them and the feature of the child. */
function relationshipFiles(operation: string, feature: string, persistence: DotNetPersistence): readonly string[] {
  return [
    `${CORE}/${feature}/Queries/${operation}Query.cs`,
    `${CORE}/${feature}/Queries/${operation}QueryValidator.cs`,
    `${CORE}/${feature}/UseCases/I${operation}UseCase.cs`,
    `${CORE}/${feature}/UseCases/${operation}UseCase.cs`,
    `src/test/UnitTest.Core/Domains/${feature}/UseCases/${operation}UseCaseTests.cs`,
    `src/test/IntegrationTest.EntryPoint.WebApi/Domains/${feature}/EntryPoints/${operation}EndpointTests.cs`,
    `src/test/IntegrationTest.Bootstrap/Commons/${operation}HttpTests.cs`,
    ...(persistence === "efcore" ? [] : [
      `${INFRA_TEST}/Domains/${feature}/Providers/${operation}GuardTests.cs`,
      `src/test/IntegrationTest.Bootstrap/Commons/${operation}HttpRuleTests.cs`,
    ]),
  ];
}

function contentOf(files: ReadonlyMap<string, string>, path: string): string {
  const content = files.get(path);
  if (content === undefined) throw new Error(`${path} was not generated.`);

  return content;
}

/**
 * The .NET relationship contract (ADR-134, ADR-135) before the profile declares the capability. There is
 * no golden until milestone 8.26: the native gate of `dotnet-generated-project.smoke.test.ts`
 * builds and tests this output, and this suite pins its files and the decisions a reader sees.
 */
describe(".NET relationships", () => {
  it.each<[string, DotNetPersistence, number, readonly (readonly [string, string])[]]>([
    [EXAMPLE, "memory", 254, [["GetOrderPageByCustomer", "Orders"]]],
    [EXAMPLE, "efcore", 253, [["GetOrderPageByCustomer", "Orders"]]],
    [RICH, "memory", 464, [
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
    [STRINGS, "memory", 254, [["GetCityPageByShipTo", "Cities"]]],
    [STRINGS, "efcore", 253, [["GetCityPageByShipTo", "Cities"]]],
    [AUDITED, "memory", 257, [["GetTicketPageByProject", "Tickets"]]],
    [AUDITED, "efcore", 256, [["GetTicketPageByProject", "Tickets"]]],
  ])("generates %s with %s: %i files, and those of each relationship", async (model, persistence, count, relationships) => {
    const files = await generateDotNetRelationships(model, persistence);

    expect(files.size).toBe(count);
    expect([...files.keys()].filter((path) => /PageBy/.test(path)).sort())
      .toEqual(relationships.flatMap(([operation, feature]) => relationshipFiles(operation, feature, persistence)).sort());
    expect([...files.keys()].filter((path) => /Transactions/.test(path)).sort()).toEqual(persistence === "efcore" ? [] : [
      `${INFRA}/Commons/Transactions/PersistenceTransaction.cs`,
      `${INFRA_TEST}/Commons/Transactions/PersistenceTransactionTests.cs`,
    ]);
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

  it("translates the required foreign key and both conflicts, once each, in both locales", async () => {
    const catalog = contentOf(
      await generateDotNetRelationships(EXAMPLE, "memory"),
      "src/main/EntryPoint.WebApi/Commons/Localization/MessageCatalog.cs",
    );

    expect([...catalog.matchAll(/\["order\.customerId[^"]*"\] = "([^"]+)"/g)].map((match) => match[1]))
      .toEqual(["customerId is required.", "O campo customerId é obrigatório."]);
    expect([...catalog.matchAll(/\["([^"]*(?:deleted|has-)[^"]*)"\] = "([^"]+)"/g)].map((match) => [match[1], match[2]])).toEqual([
      ["customer.has-orders", "Customer has active orders."],
      ["order.customer-deleted", "Order cannot be restored because its customer is deleted."],
      ["customer.has-orders", "Customer: existem registros ativos de Order."],
      ["order.customer-deleted", "Order: não é possível restaurar porque o registro de Customer foi excluído."],
    ]);
  });

  it("stores every parent before the child in the HTTP tests, which the parent checks require", async () => {
    const tests = contentOf(
      await generateDotNetRelationships(RICH, "memory"),
      "src/test/IntegrationTest.Bootstrap/Commons/CompositionRootTests.cs",
    );
    const orderTest = tests.slice(tests.indexOf("CreatesOrderThenReadsItBack"));
    const stored = [...orderTest.slice(0, orderTest.indexOf('PostAsync("/orders"')).matchAll(/StoreAsync\(client, "([^"]+)"/g)]
      .map((match) => match[1]);

    expect(stored).toEqual(["/regions", "/regions", "/customers", "/customers", "/warehouses", "/warehouses"]);
  });

  it("checks the parents and writes last, in one pass through the gate", async () => {
    const files = await generateDotNetRelationships(RICH, "memory");
    const providers: readonly (readonly [string, readonly string[]])[] = [
      ["Orders/Providers/CreateOrderProvider.cs", [
        "return transaction.ExecuteAsync(async () =>",
        "customerRepository.FindByIdAsync(entity.BillingCustomerId,",
        "customerRepository.FindByIdAsync(shippingCustomerId,",
        "warehouseRepository.FindByIdAsync(entity.WarehouseId,",
        "repository.AddAsync(",
      ]],
      ["Orders/Providers/UpdateOrderProvider.cs", [
        "return transaction.ExecuteAsync(async () =>",
        "customerRepository.FindByIdAsync(entity.BillingCustomerId,",
        "customerRepository.FindByIdAsync(shippingCustomerId,",
        "warehouseRepository.FindByIdAsync(entity.WarehouseId,",
        "repository.ReplaceAsync(",
      ]],
      ["Orders/Providers/RestoreOrderProvider.cs", [
        "return transaction.ExecuteAsync(async () =>",
        "repository.FindDeletedByIdAsync(id,",
        "customerRepository.FindByIdAsync(current.BillingCustomerId,",
        "customerRepository.FindByIdAsync(shippingCustomerId,",
        "warehouseRepository.FindByIdAsync(current.WarehouseId,",
        "repository.RestoreAsync(",
      ]],
      ["Customers/Providers/DeleteCustomerProvider.cs", [
        "return transaction.ExecuteAsync(async () =>",
        "orderRepository.ExistsActiveByBillingCustomerIdAsync(id,",
        "orderRepository.ExistsActiveByShippingCustomerIdAsync(id,",
        "repository.SoftDeleteAsync(",
      ]],
    ];

    for (const [path, steps] of providers) {
      const provider = contentOf(files, `${INFRA}/Domains/${path}`);
      const positions = steps.map((step) => provider.indexOf(step));

      expect(positions, path).not.toContain(-1);
      expect(positions, path).toEqual([...positions].sort((left, right) => left - right));
      expect(provider.match(/ExecuteAsync\(async/g), path).toHaveLength(1);
    }
  });

  // Milestone 8.25 inverts this test: it adds the same checks to efcore together with their row locks.
  it("leaves efcore without any check until 8.25, and does not promise one", async () => {
    const files = await generateDotNetRelationships(RICH, "efcore");
    const infra = [...files].filter(([path]) => /Infra\.Persistence|Bootstrap/.test(path));

    expect(infra.length).toBeGreaterThan(0);
    for (const [path, content] of infra) {
      expect(content, path).not.toMatch(/PersistenceTransaction|ExistsActiveBy|has-orders|-deleted"/);
    }
    expect(contentOf(files, "README.md")).not.toContain("active parent");
    expect(contentOf(await generateDotNetRelationships(RICH, "memory"), "README.md")).toContain("run a single instance.");
  });

  it("generates byte-identical output twice", async () => {
    expect([...await generateDotNetRelationships(RICH, "efcore")]).toEqual([...await generateDotNetRelationships(RICH, "efcore")]);
    expect([...await generateDotNetRelationships(RICH, "memory")]).toEqual([...await generateDotNetRelationships(RICH, "memory")]);
  });
});
