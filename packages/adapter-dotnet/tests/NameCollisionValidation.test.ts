import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, Entity, Relationship } from "@corporate-code-generator/core";

import { generatedTypeNames, relationshipTypeNames } from "../src/naming/GeneratedTypeNames.js";
import {
  EF_CORE_FEATURE_SEGMENTS,
  EF_CORE_ROOT_SEGMENT_LOCATIONS,
  ENTITY_AMBIGUOUS_FRAMEWORK_TYPES,
  ENTITY_SHADOWING_NAMESPACES,
  ENTITY_SHADOWING_TEST_TYPES,
  RECORD_DECLARED_MEMBER_NAMES,
} from "../src/naming/ReservedNames.js";
import {
  DotNetModelValidationError,
  type DotNetModelValidationIssue,
} from "../src/validation/DotNetModelValidationError.js";
import { DotNetModelValidator } from "../src/validation/DotNetModelValidator.js";

const EF_CORE_ONLY =
  " Only 'persistence=efcore' has this conflict, but the name is rejected for both options so that the model stays valid when the option changes.";
const SERIALIZATION = "System.Text.Json.Serialization";
const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };

function attribute(name: string, type: Attribute["type"] = "string"): Attribute {
  return { name, type, required: false, identifier: false };
}

function entity(name: string, over: Partial<Entity> = {}): Entity {
  return { name, attributes: [id], ...over };
}

function to(target: Entity): Relationship {
  return { name: `the${target.name}`, target, cardinality: "many-to-one", required: true, onDelete: "restrict" };
}

function issuesOf(entities: readonly Entity[], namespace = "io.example.sales"): readonly DotNetModelValidationIssue[] {
  const application: ApplicationModel = { schemaVersion: "1.1", name: "sales", namespace, entities };

  try {
    new DotNetModelValidator().validate(application);
  } catch (error) {
    expect(error).toBeInstanceOf(DotNetModelValidationError);

    return (error as DotNetModelValidationError).issues;
  }

  return [];
}

const order = entity("Order");
const audited = entity("Order", { audited: true });
const titled = entity("Order", { attributes: [id, attribute("title")] });
const dated = entity("Order", { attributes: [id, attribute("at", "datetime")] });

function rootIssue(segment: string, location: string, efCoreOnly = false): DotNetModelValidationIssue {
  return {
    code: "DOTNET017",
    message:
      `Namespace segment '${segment}' of the root namespace 'Io.${segment}.Sales' is also the type '${location}.${segment}' that generated code refers to by its simple name; inside that namespace '${segment}' would resolve to the namespace.${efCoreOnly ? EF_CORE_ONLY : ""} Change 'application.namespace'.`,
    path: "application.namespace",
  };
}

function entityIssue(code: string, name: string, reason: string): DotNetModelValidationIssue {
  return { code, message: `Entity '${name}' has the C# type name '${name}', ${reason} Change the entity name.`, path: "entities[0].name" };
}

/** The measured lists, spelled out: the cases below read them from the source. */
describe("reserved name lists", () => {
  it("holds the types that only efcore refers to", () => {
    expect(Object.fromEntries(EF_CORE_ROOT_SEGMENT_LOCATIONS)).toEqual({
      ApplicationDbContext: "Infra.Persistence.Database",
      CommandEventData: "Microsoft.EntityFrameworkCore.Diagnostics",
      DbCommand: "System.Data.Common",
      DbCommandInterceptor: "Microsoft.EntityFrameworkCore.Diagnostics",
      DbContext: "Microsoft.EntityFrameworkCore",
      DbContextOptions: "Microsoft.EntityFrameworkCore",
      DbDataReader: "System.Data.Common",
      DbException: "System.Data.Common",
      DbUpdateException: "Microsoft.EntityFrameworkCore",
      EfCoreTestDatabase: "IntegrationTest.Infra.Persistence.Commons",
      Expression: "System.Linq.Expressions",
      IConfiguration: "Microsoft.Extensions.Configuration",
      IHostEnvironment: "Microsoft.Extensions.Hosting",
      IServiceScope: "Microsoft.Extensions.DependencyInjection",
      IWebHostBuilder: "Microsoft.AspNetCore.Hosting",
      ModelBuilder: "Microsoft.EntityFrameworkCore",
      ModelConfigurationBuilder: "Microsoft.EntityFrameworkCore",
      ServiceCollection: "Microsoft.Extensions.DependencyInjection",
      ServiceProvider: "Microsoft.Extensions.DependencyInjection",
      SqliteConnection: "Microsoft.Data.Sqlite",
    });
    expect([...EF_CORE_FEATURE_SEGMENTS]).toEqual(["DbException", "DbUpdateException", "EfCoreTestDatabase", "Expression"]);
  });

  it("holds the namespaces and types an entity cannot be named like", () => {
    const always = (names: readonly string[], location?: string): object =>
      Object.fromEntries(names.map((name) => [name, { location: location ?? name }]));
    const efCoreOnly = (names: readonly string[], location?: string): object =>
      Object.fromEntries(names.map((name) => [name, { location: location ?? name, efCoreOnly: true }]));

    expect(Object.fromEntries(ENTITY_SHADOWING_NAMESPACES)).toEqual({
      ...always(["MessagePack", "Microsoft", "Mono", "Nerdbank", "Polyfills", "System", "Windows", "Xunit"]),
      ...efCoreOnly(["Database"], "Infra.Persistence.Database"),
      ...efCoreOnly(["FxResources", "JetBrains", "Npgsql", "NpgsqlTypes", "SQLitePCL"]),
    });
    expect(Object.fromEntries(ENTITY_AMBIGUOUS_FRAMEWORK_TYPES)).toEqual({
      ...always(["HttpClientFactoryExtensions", "HttpMessageHandlerFactoryExtensions", "IHttpClientFactory", "IHttpMessageHandlerFactory"], "System.Net.Http"),
      ...efCoreOnly([
        "EntityFrameworkServiceCollectionExtensions", "NpgsqlServiceCollectionExtensions", "SqliteServiceCollectionExtensions",
      ], "Microsoft.Extensions.DependencyInjection"),
    });
    expect(Object.fromEntries(ENTITY_SHADOWING_TEST_TYPES)).toEqual({
      ...always(["HealthEndpointTests"], "IntegrationTest.EntryPoint.WebApi.Commons"),
      ...efCoreOnly(["EfCoreTestDatabase"], "IntegrationTest.Infra.Persistence.Commons"),
    });
    expect([...RECORD_DECLARED_MEMBER_NAMES]).toEqual(["EqualityContract", "Equals", "GetHashCode", "PrintMembers", "ToString"]);
  });
});

describe("names of the root namespace", () => {
  it.each([
    "io.acme.system", "system.acme", "com.microsoft.app", "microsoft.acme", "core.acme", "infra.acme", "io.acme.io", "orders.acme",
  ])("accepts %s, which the qualified names of the generated code no longer resolve against", (namespace) => {
    expect(issuesOf([order], namespace)).toEqual([]);
  });

  it.each<[string, string, Entity]>([
    ["JsonConverterAttribute", SERIALIZATION, order],
    ["JsonPropertyNameAttribute", SERIALIZATION, order],
    ["JsonIgnoreAttribute", SERIALIZATION, titled],
    ["IClock", "Core.Commons.Time", audited],
  ])("DOTNET017: segment %s", (segment, location, model) => {
    expect(issuesOf([model], `io.${segment}.sales`)).toEqual([rootIssue(segment, location)]);
  });

  it("DOTNET017: segment JsonIgnoreAttribute when the only value a PATCH can change is a relationship", () => {
    expect(issuesOf([order, entity("Item", { relationships: [to(order)] })], "io.JsonIgnoreAttribute.sales").map(({ code }) => code))
      .toEqual(["DOTNET017"]);
  });

  it.each(["IClock", "JsonIgnoreAttribute"])("accepts segment %s when nothing generated refers to it", (segment) => {
    expect(issuesOf([order, entity("Item")], `io.${segment}.sales`)).toEqual([]);
  });

  it.each([...EF_CORE_ROOT_SEGMENT_LOCATIONS])("DOTNET017: segment %s, which only efcore refers to", (segment, location) => {
    expect(issuesOf([order], `io.${segment}.sales`)).toEqual([rootIssue(segment, location, true)]);
  });

  it("DOTNET019: segment equal to the tombstone of an entity", () => {
    expect(issuesOf([order], "io.orderTombstone")).toEqual([{
      code: "DOTNET019",
      message:
        "Entity 'Order' generates the type 'Core.Domains.Orders.Models.OrderTombstone', whose name is also the namespace segment 'OrderTombstone' of the root namespace 'Io.OrderTombstone'; generated code that refers to 'OrderTombstone' by its simple name would resolve to the namespace. Change 'application.namespace' or the entity name.",
      path: "entities[0].name",
    }]);
  });
});

describe("names of a feature", () => {
  const item = (plural: string): Entity => entity("Item", { plural });

  function pluralIssue(plural: string, location: string, efCoreOnly = false): DotNetModelValidationIssue {
    return {
      code: "DOTNET017",
      message:
        `Namespace segment '${plural}' of entity 'Item' is also the type '${location}.${plural}' that generated code refers to by its simple name; inside that namespace '${plural}' would resolve to the namespace.${efCoreOnly ? EF_CORE_ONLY : ""} Change the 'plural' of entity 'Item'.`,
      path: "entities[0].plural",
    };
  }

  it.each<[string, string, Entity]>([
    ["JsonPropertyNameAttribute", SERIALIZATION, order],
    ["JsonConverterAttribute", SERIALIZATION, dated],
    ["JsonIgnoreAttribute", SERIALIZATION, titled],
    ["IClock", "Core.Commons.Time", audited],
  ])("DOTNET017: plural %s", (plural, location, other) => {
    expect(issuesOf([item(plural), other])).toEqual([pluralIssue(plural, location)]);
  });

  it.each([...EF_CORE_FEATURE_SEGMENTS])("DOTNET017: plural %s, which only efcore refers to", (plural) => {
    expect(issuesOf([item(plural), order])).toEqual([pluralIssue(plural, EF_CORE_ROOT_SEGMENT_LOCATIONS.get(plural) as string, true)]);
  });

  it.each([
    ...[...EF_CORE_ROOT_SEGMENT_LOCATIONS.keys()].filter((name) => name !== "ApplicationDbContext" && !EF_CORE_FEATURE_SEGMENTS.has(name)),
    "IClock", "JsonConverterAttribute", "JsonIgnoreAttribute", "Microsoft", "System", "OrderEndpoints", "Items",
  ])("accepts plural %s, which the code of a feature does not refer to", (plural) => {
    expect(issuesOf([item(plural), order])).toEqual([]);
  });

  it("skips a plural that is not a C# name, which has its own code", () => {
    expect(issuesOf([item("2x")]).map(({ code }) => code)).toEqual(["DOTNET021"]);
  });

  it.each(generatedTypeNames("Order").filter(({ name }) => name !== "OrderEndpoints").map(({ name, location }) => [name, location]))(
    "DOTNET019: plural %s, a type another entity generates",
    (plural, location) => {
      expect(issuesOf([item(plural), order])).toEqual([{
        code: "DOTNET019",
        message:
          `Namespace segment '${plural}' of entity 'Item' is also the type '${location}.${plural}' that entity 'Order' generates; generated code that refers to '${plural}' by its simple name would resolve to the namespace. Change the 'plural' of entity 'Item'.`,
        path: "entities[0].plural",
      }]);
    },
  );

  it("DOTNET019: plural equal to a type the entity itself generates", () => {
    expect(issuesOf([item("CreateItemCommand")]).map(({ code, path }) => [code, path])).toEqual([["DOTNET019", "entities[0].plural"]]);
  });

  it.each(Object.values(relationshipTypeNames("Order", "TheCustomer")))("DOTNET019: plural %s, a type a relationship generates", (plural) => {
    const customer = entity("Customer");
    const issues = issuesOf([item(plural), customer, entity("Order", { relationships: [to(customer)] })]);

    expect(issues.map(({ code, path }) => [code, path])).toEqual([["DOTNET019", "entities[0].plural"]]);
    expect(issues[0]?.message).toContain("that entity 'Order' generates");
  });
});

describe("names of an entity", () => {
  it.each([...ENTITY_SHADOWING_NAMESPACES])("DOTNET003: %s, a namespace every generated file can see", (name, { location, efCoreOnly }) => {
    expect(issuesOf([entity(name)])).toEqual([entityIssue(
      "DOTNET003",
      name,
      `which is also the namespace '${location}' that the generated project declares or references; the type's simple name would resolve to the namespace.${efCoreOnly === true ? EF_CORE_ONLY : ""}`,
    )]);
  });

  it.each(["EqualityContract", "Equals", "GetHashCode", "PrintMembers", "ToString"])("DOTNET013: %s, a member of every record", (name) => {
    expect(issuesOf([entity(name)])).toEqual([entityIssue(
      "DOTNET013",
      name,
      "which is also a member the generated record declares; C# does not allow a member named like its enclosing type.",
    )]);
  });

  it.each(["CreatedAt", "UpdatedAt"])("DOTNET013: %s only when that entity is audited", (name) => {
    expect(issuesOf([entity(name, { audited: true })])).toEqual([entityIssue(
      "DOTNET013",
      name,
      "which is also a member the generated record declares because the entity is audited; C# does not allow a member named like its enclosing type.",
    )]);
    expect(issuesOf([entity(name), audited])).toEqual([]);
  });

  it.each(["Clone", "GetType", "DeletedAt", "Transactions", "OrderMapper", "AreaPage"])("accepts %s", (name) => {
    expect(issuesOf([entity(name, { audited: true }), order])).toEqual([]);
  });

  it.each([
    ["HealthEndpointTests", "IntegrationTest.EntryPoint.WebApi.Commons", ""],
    ["EfCoreTestDatabase", "IntegrationTest.Infra.Persistence.Commons", EF_CORE_ONLY],
  ])("DOTNET015: %s, a shared test type", (name, location, suffix) => {
    expect(issuesOf([entity(name)])).toEqual([entityIssue(
      "DOTNET015",
      name,
      `which is also the generated type '${location}.${name}'; generated tests that refer to both could not compile.${suffix}`,
    )]);
  });

  it.each(["IClock", "FixedClock"])("DOTNET015: %s when the entity or a direct parent is audited", (name) => {
    const expected = [entityIssue(
      "DOTNET015",
      name,
      "which is also a type the generated code or tests declare for an audited entity; code that refers to both could not compile.",
    )];

    expect(issuesOf([entity(name, { audited: true })])).toEqual(expected);
    expect(issuesOf([entity(name, { relationships: [to(audited)] }), audited])).toEqual(expected);
    expect(issuesOf([entity(name, { relationships: [to(order)] }), order])).toEqual([]);
    expect(issuesOf([entity(name), audited])).toEqual([]);
  });

  it.each([...ENTITY_AMBIGUOUS_FRAMEWORK_TYPES])("DOTNET020: %s, a framework type a generated file imports", (name, { location, efCoreOnly }) => {
    expect(issuesOf([entity(name)])).toEqual([entityIssue(
      "DOTNET020",
      name,
      `which '${location}' also declares; generated code that imports that namespace would find '${name}' ambiguous.${efCoreOnly === true ? EF_CORE_ONLY : ""}`,
    )]);
  });
});

describe("names of two entities", () => {
  it.each([[["Order", "DeletedOrder"]], [["DeletedOrder", "Order"]]])("DOTNET022: %s generate the same types", (names) => {
    expect(issuesOf(names.map((name) => entity(name)))).toEqual([{
      code: "DOTNET022",
      message:
        `Entities '${names[0]}' and '${names[1]}' both derive the operation 'GetDeletedOrderById' and generate the type 'GetDeletedOrderByIdUseCase'; generated code that refers to both could not compile. Change the name of one of the two entities.`,
      path: "entities[1].name",
    }]);
  });

  it("DOTNET022: leaves an entity declared twice to its own code", () => {
    expect(issuesOf([order, entity("order")]).map(({ code }) => code)).toEqual(["DOTNET008"]);
  });

  it.each(["OrderPage", "OrderTombstone", "OrderTombstonePage", "CreateOrderUseCase"])("accepts %s next to Order", (name) => {
    expect(issuesOf([order, entity(name)])).toEqual([]);
  });

  /** The types of `Order` that the code of a relationship imports, whichever end `Order` is. */
  const operations = ["CreateOrder", "GetOrderById", "GetOrderPage", "UpdateOrder", "PatchOrder", "DeleteOrder", "RestoreOrder", "GetDeletedOrderById", "GetDeletedOrderPage"];
  const queries = operations.filter((name) => name.startsWith("Get"));
  const imported = ["OrderTombstone", ...operations.flatMap((name) => [`${name}UseCase`, `I${name}UseCase`]), ...queries.flatMap((name) => [`${name}Query`, `${name}QueryValidator`])];
  const providers = operations.filter((name) => name !== "PatchOrder").map((name) => `${name}Provider`);

  it.each([...imported, ...providers])("DOTNET015: %s as a child of Order", (name) => {
    const issues = issuesOf([entity(name, { relationships: [to(order)] }), order]);

    expect(issues.map(({ code, path }) => [code, path])).toEqual([["DOTNET015", "entities[0].name"]]);
  });

  it.each([...imported, ...operations.map((name) => `${name}UseCaseTests`)])("DOTNET015: %s as a parent of Order", (name) => {
    const parent = entity(name);
    const issues = issuesOf([parent, entity("Order", { relationships: [to(parent)] })]);

    expect(issues.map(({ code, path }) => [code, path])).toEqual([["DOTNET015", "entities[0].name"]]);
  });

  it("DOTNET015: names both ends and the type", () => {
    expect(issuesOf([entity("OrderTombstone", { relationships: [to(order)] }), order])).toEqual([{
      code: "DOTNET015",
      message:
        "Entity 'OrderTombstone' has the C# type name 'OrderTombstone', which is also the type 'Core.Domains.Orders.Models.OrderTombstone' that entity 'Order' generates. A relationship joins the two, and its generated code or tests refer to both; they could not compile. Change the name of one of the two entities.",
      path: "entities[0].name",
    }]);
  });

  it("DOTNET015: names the test class of a use case of the child", () => {
    const parent = entity("CreateOrderUseCaseTests");

    expect(issuesOf([parent, entity("Order", { relationships: [to(parent)] })])).toEqual([{
      code: "DOTNET015",
      message:
        "Entity 'CreateOrderUseCaseTests' has the C# type name 'CreateOrderUseCaseTests', which is also the type 'UnitTest.Core.Domains.Orders.UseCases.CreateOrderUseCaseTests' that entity 'Order' generates. A relationship joins the two, and its generated code or tests refer to both; they could not compile. Change the name of one of the two entities.",
      path: "entities[0].name",
    }]);
  });

  it("DOTNET015: reports every entity that conflicts", () => {
    const children = ["OrderTombstone", "CreateOrderUseCase"].map((name) => entity(name, { relationships: [to(order)] }));

    expect(issuesOf([...children, order]).map(({ code, path }) => [code, path])).toEqual([
      ["DOTNET015", "entities[0].name"],
      ["DOTNET015", "entities[1].name"],
    ]);
  });

  it("DOTNET015: a type of a relationship, between its child and another parent or a child of the child", () => {
    const customer = entity("Customer");
    const type = relationshipTypeNames("Order", "TheCustomer").getPageQuery;
    const parent = entity(type);
    const child = entity("Order", { relationships: [to(customer)] });

    expect(issuesOf([customer, parent, entity("Order", { relationships: [to(customer), to(parent)] })]).map(({ code }) => code)).toEqual(["DOTNET015"]);
    expect(issuesOf([customer, child, entity(type, { relationships: [to(child)] })]).map(({ code }) => code)).toEqual(["DOTNET015"]);
    expect(issuesOf([customer, child, entity(type, { relationships: [to(customer)] })])).toEqual([]);
  });

  it("DOTNET015: reports a name once when several relationships join the same entities", () => {
    const child = entity("OrderTombstone", { relationships: [to(order), { ...to(order), name: "other" }] });

    expect(issuesOf([child, order]).map(({ code }) => code)).toEqual(["DOTNET015"]);
  });

  it.each(["OrderMapper", "OrderResponse", "CreateOrderCommand", "ICreateOrderGateway", "OrderEndpoints", "CreateOrderRequest", "OrderPresenter", "CreateOrderUseCaseTests"])(
    "accepts %s as a child of Order", (name) => {
      expect(issuesOf([entity(name, { relationships: [to(order)] }), order])).toEqual([]);
    });

  it.each(["CreateOrderProvider", "OrderMapper", "ICreateOrderUseCaseTests", "OrderTombstoneTests", "GetOrderByIdQueryTests", "OrderPresenter"])("accepts %s as a parent of Order", (name) => {
    const parent = entity(name);

    expect(issuesOf([parent, entity("Order", { relationships: [to(parent)] })])).toEqual([]);
  });

  it("accepts a name of the types of an entity that no relationship joins to it", () => {
    const region = entity("Region");
    const sibling = entity("CreateOrderUseCase");
    const child = entity("Item", { relationships: [to(order), to(sibling), to(region)] });

    expect(issuesOf([region, order, sibling, child])).toEqual([]);
  });

  it.each([
    ["FakeUseCases", "child"], ["FakeUseCase", "child"], ["FakeUseCases", "parent"],
  ])("DOTNET015: %s as the %s of a relationship", (name, end) => {
    const parent = end === "parent" ? entity(name) : order;
    const child = end === "child" ? entity(name, { relationships: [to(order)] }) : entity("Order", { relationships: [to(parent)] });

    expect(issuesOf(end === "child" ? [child, parent] : [parent, child])).toEqual([entityIssue(
      "DOTNET015",
      name,
      `which is also a type that the generated tests of a relationship of entity '${child.name}' declare; they refer to both and could not compile.`,
    )]);
  });

  it("accepts FakeUseCase as a parent, and both names outside a relationship", () => {
    const parent = entity("FakeUseCase");

    expect(issuesOf([parent, entity("Order", { relationships: [to(parent)] })])).toEqual([]);
    expect(issuesOf([order, entity("Item", { relationships: [to(order)] }), entity("FakeUseCases")])).toEqual([]);
  });
});

describe("names of an attribute", () => {
  const attributesOf = (names: readonly string[], over: Partial<Entity> = {}): Entity =>
    entity("Order", { attributes: [id, ...names.map((name) => attribute(name))], ...over });

  it.each([
    ["deletedAt", "OrderTombstone", false],
    ["deletionScope", "OrderEntity", false],
    ["createdAt", "Order", true],
    ["UpdatedAt", "Order", true],
  ])("DOTNET013: %s, which %s already declares", (name, type, isAudited) => {
    const property = name.charAt(0).toUpperCase() + name.slice(1);

    expect(issuesOf([attributesOf(["title", name], { audited: isAudited })])).toEqual([{
      code: "DOTNET013",
      message: `Attribute '${name}' of entity 'Order' becomes property '${property}', which the generated type '${type}' already declares. Change the attribute name.`,
      path: "entities.Order.attributes[2].name",
    }]);
  });

  it("accepts createdAt and updatedAt when the entity is not audited", () => {
    expect(issuesOf([attributesOf(["createdAt", "updatedAt"]), entity("Item", { audited: true })])).toEqual([]);
  });

  it("DOTNET014: the presence flag of another attribute", () => {
    expect(issuesOf([attributesOf(["totalProvided", "total"])])).toEqual([{
      code: "DOTNET014",
      message:
        "Attribute 'totalProvided' of entity 'Order' becomes property 'TotalProvided', which is also the presence flag that the generated PATCH command declares for attribute 'total'. Change the name of one of the two attributes.",
      path: "entities.Order.attributes[1].name",
    }]);
  });

  it("accepts a flag name that no other attribute owns, and that of the identifier, which a PATCH cannot change", () => {
    expect(issuesOf([attributesOf(["totalProvided", "idProvided"])])).toEqual([]);
  });

  it("skips an attribute whose name is not a C# name, which has its own code", () => {
    expect(issuesOf([attributesOf(["total", "2x"])]).map(({ code }) => code)).toEqual(["DOTNET011"]);
  });
});
