import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, Entity, Relationship } from "@corporate-code-generator/core";

import { relationshipTypeNames } from "../src/naming/GeneratedTypeNames.js";
import { RELATIONSHIP_REFERENCED_TYPE_LOCATIONS } from "../src/naming/ReservedNames.js";
import {
  DotNetModelValidationError,
  type DotNetModelValidationIssue,
} from "../src/validation/DotNetModelValidationError.js";
import { DotNetModelValidator, IMPORTED_NAMESPACE_GROUPS } from "../src/validation/DotNetModelValidator.js";

const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };
const customer: Entity = { name: "Customer", attributes: [id] };

function text(name: string): Attribute {
  return { name, type: "string", required: true, identifier: false };
}

function relation(name: string, target: Entity = customer): Relationship {
  return { name, target, cardinality: "many-to-one", required: true, onDelete: "restrict" };
}

function model(entities: readonly Entity[], namespace = "io.example.sales"): ApplicationModel {
  return { schemaVersion: "1.1", name: "orders", namespace, entities };
}

function order(attributes: readonly Attribute[], ...relationships: Relationship[]): Entity {
  return { name: "Order", attributes: [id, ...attributes], relationships };
}

function issuesOf(
  application: ApplicationModel,
  validator: DotNetModelValidator = new DotNetModelValidator(),
): readonly DotNetModelValidationIssue[] {
  try {
    validator.validate(application);
  } catch (error) {
    expect(error).toBeInstanceOf(DotNetModelValidationError);

    return (error as DotNetModelValidationError).issues;
  }

  return [];
}

describe("relationship validation", () => {
  it("accepts one, several and qualified relationships", () => {
    const region: Entity = { name: "Region", attributes: [id] };

    expect(issuesOf(model([
      region,
      { ...customer, relationships: [relation("region", region)] },
      order([text("status")], relation("billingCustomer"), relation("shippingCustomer"), relation("region", region)),
    ]))).toEqual([]);
  });

  it("DOTNET011: a relationship name that is not a C# name, at its own path", () => {
    expect(issuesOf(model([customer, order([], relation("customer"), relation("ship-to"))]))).toEqual([{
      code: "DOTNET011",
      message:
        "Relationship 'ship-to' of entity 'Order' is not a valid C# property name; it must start with an ASCII letter and contain only ASCII letters, digits and underscores.",
      path: "entities[1].relationships[1].name",
    }]);
  });

  it("DOTNET012: a foreign key named like its own record", () => {
    expect(issuesOf(model([customer, { ...order([], relation("customer")), name: "customerId" }]))).toEqual([{
      code: "DOTNET012",
      message:
        "Relationship 'customer' of entity 'customerId' becomes property 'CustomerId', which is the record's own type name; C# does not allow a member named like its enclosing type.",
      path: "entities[1].relationships[0].name",
    }]);
  });

  it.each([
    ["customerId", "CustomerId"],
    ["customerIdProvided", "CustomerIdProvided"],
  ])("DOTNET014: attribute %s generates a property the relationship also generates", (attribute, property) => {
    expect(issuesOf(model([customer, order([text(attribute)], relation("customer"))]))).toEqual([{
      code: "DOTNET014",
      message:
        `Relationship 'customer' of entity 'Order' generates property '${property}', which attribute '${attribute}' already generates.`,
      path: "entities[1].relationships[0].name",
    }]);
  });

  it("DOTNET014 and DOTNET023: two spellings of one relationship name share every derived name", () => {
    const path = "entities[1].relationships[1].name";

    expect(issuesOf(model([customer, order([], relation("ship_to"), relation("shipTo"))]))).toEqual([
      {
        code: "DOTNET014",
        message:
          "Relationship 'shipTo' of entity 'Order' generates property 'ShipToId', which relationship 'ship_to' already generates.",
        path,
      },
      {
        code: "DOTNET023",
        message:
          "Relationship 'shipTo' of entity 'Order' derives operation 'GetOrderPageByShipTo', which relationship 'ship_to' of entity 'Order' already derives.",
        path,
      },
    ]);
  });

  it("DOTNET023: a column that differs only in letter case from an attribute's column", () => {
    expect(issuesOf(model([customer, order([text("customerid")], relation("customer"))]))).toEqual([{
      code: "DOTNET023",
      message:
        "Relationship 'customer' of entity 'Order' derives column 'CustomerId', which differs only in letter case from column 'Customerid' of attribute 'customerid'; SQLite and the JSON contract treat both as one name.",
      path: "entities[1].relationships[0].name",
    }]);
  });

  it("DOTNET023: a column that differs only in letter case from an earlier relationship's column", () => {
    expect(issuesOf(model([customer, order([], relation("shipTo"), relation("shipto"))]))).toEqual([
      expect.objectContaining({
        code: "DOTNET023",
        message: expect.stringContaining("column 'ShiptoId', which differs only in letter case from column 'ShipToId' of relationship 'shipTo'"),
        path: "entities[1].relationships[1].name",
      }),
    ]);
  });

  // Java rejects this model, because both of its columns are customer_id. Here every name differs:
  // property and column Customer_id against CustomerId, and JSON customer_id against customerId.
  it("accepts attribute customer_id next to relationship customer", () => {
    expect(issuesOf(model([customer, order([text("customer_id")], relation("customer"))]))).toEqual([]);
  });

  it("does not compare the members of different entities", () => {
    const invoice: Entity = { name: "Invoice", attributes: [id, text("customerId")] };

    expect(issuesOf(model([customer, invoice, order([], relation("customer"))]))).toEqual([]);
  });

  it.each<[string, Entity, Relationship, string]>([
    ["get-by-id", { name: "OrderPage", attributes: [id] }, relation("id"), "GetOrderPageById"],
    ["page", { name: "OrderPageByCustomer", attributes: [id] }, relation("customerPage"), "GetOrderPageByCustomerPage"],
  ])("DOTNET023: an operation spelled like the %s operation of another entity", (_, other, relationship, operation) => {
    const child: Entity = { name: "Order", attributes: [{ ...id, name: "code" }], relationships: [relationship] };

    expect(issuesOf(model([customer, other, child]))).toEqual([{
      code: "DOTNET023",
      message:
        `Relationship '${relationship.name}' of entity 'Order' derives operation '${operation}', which entity '${other.name}' already derives.`,
      path: "entities[2].relationships[0].name",
    }]);
  });

  it.each<[string, string, Relationship, string]>([
    ["deleted get-by-id", "OrderPage", relation("id"), "GetDeletedOrderPageById"],
    ["deleted page", "OrderPageByCustomer", relation("customerPage"), "GetDeletedOrderPageByCustomerPage"],
  ])("DOTNET023: an operation spelled like the %s operation of another entity", (_, otherName, relationship, operation) => {
    const child: Entity = { name: "DeletedOrder", attributes: [{ ...id, name: "code" }], relationships: [relationship] };

    expect(issuesOf(model([customer, { name: otherName, attributes: [id] }, child]))).toEqual([
      expect.objectContaining({ code: "DOTNET023", message: expect.stringContaining(`operation '${operation}', which entity '${otherName}'`) }),
    ]);
  });

  it.each([
    ["GetOrderPageByCustomerQuery", "Queries"],
    ["GetOrderPageByCustomerQueryValidator", "Queries"],
    ["IGetOrderPageByCustomerUseCase", "UseCases"],
    ["GetOrderPageByCustomerUseCase", "UseCases"],
  ])("DOTNET019: the root namespace has the segment %s", (type, folder) => {
    expect(issuesOf(model([customer, order([], relation("customer"))], `io.${type}`))).toEqual([{
      code: "DOTNET019",
      message:
        `Relationship 'customer' of entity 'Order' generates the type 'Core.Domains.Orders.${folder}.${type}', whose name is also a segment of the root namespace; generated code that refers to '${type}' by its simple name would resolve to the namespace.`,
      path: "entities[1].relationships[0].name",
    }]);
  });

  it("reports the relationship itself when the root namespace is missing", () => {
    const { namespace: _namespace, ...withoutNamespace } = model([customer, order([text("customerId")], relation("customer"))]);

    expect(issuesOf(withoutNamespace).map(({ code }) => code)).toEqual(["DOTNET001", "DOTNET014"]);
  });

  it("DOTNET020: every import group rejects the relationship types its files refer to", () => {
    const types = relationshipTypeNames("Order", "Customer");
    const both = [types.getPageUseCaseInterface, types.getPageUseCase];

    expect(IMPORTED_NAMESPACE_GROUPS.map((group) => [group.label, group.relationshipReferenced?.(types)])).toEqual([
      ["web API endpoints", [types.getPageUseCaseInterface]],
      ["web API endpoint tests", both],
      ["bootstrap registrations", both],
      ["bootstrap tests", both],
    ]);

    for (const group of IMPORTED_NAMESPACE_GROUPS) {
      const namespace = group.namespaces[0] as string;
      const type = types.getPageUseCaseInterface;
      const validator = new DotNetModelValidator([group], new Map([[type, ["Unrelated", namespace]]]));

      expect(issuesOf(model([customer, order([], relation("customer"))]), validator), group.label).toEqual([{
        code: "DOTNET020",
        message:
          `Relationship 'customer' of entity 'Order' generates the type '${type}', which the generated ${group.label} refer to by its simple name while importing '${namespace}', which also declares '${type}'; the reference would be ambiguous.`,
        path: "entities[1].relationships[0].name",
      }]);
    }
  });

  it("DOTNET020: ignores a type declared by a namespace the files do not import, and a group without relationship types", () => {
    const type = relationshipTypeNames("Order", "Customer").getPageUseCaseInterface;
    const application = model([customer, order([], relation("customer"))]);
    const endpoints = IMPORTED_NAMESPACE_GROUPS[0]!;
    const { relationshipReferenced: _relationshipReferenced, ...withoutRelationships } = endpoints;

    expect(issuesOf(application, new DotNetModelValidator([endpoints], new Map([[type, ["Unrelated"]]])))).toEqual([]);
    expect(issuesOf(application, new DotNetModelValidator([withoutRelationships], new Map([[type, [endpoints.namespaces[0]!]]])))).toEqual([]);
  });

  it.each([
    ["PersistenceTransaction", "Infra.Persistence.Commons.Transactions"],
    ["CustomerRepository", "Infra.Persistence.Domains.Customers.Repositories"],
    ["customerEntity", "Infra.Persistence.Domains.Customers.Models"],
    ["ApplicationDbContext", "Infra.Persistence.Database"],
    ["postgreSqlTestDatabase", "IntegrationTest.Infra.Persistence.Commons"],
  ])("DOTNET015: an entity named %s, only in a model with relationships", (name, location) => {
    const named: Entity = { name, attributes: [id] };
    const typeName = name.charAt(0).toUpperCase() + name.slice(1);

    expect(issuesOf(model([customer, named, order([], relation("customer"))]))).toEqual([{
      code: "DOTNET015",
      message:
        `Entity '${name}' has the C# type name '${typeName}', which is also the generated type '${location}.${typeName}'. This model has relationships, and their generated code or tests refer to both; they could not compile.`,
      path: "entities[1].name",
    }]);
    expect(issuesOf(model([customer, named, order([])]))).toEqual([]);
    expect(issuesOf(model([customer, named, { ...order([]), relationships: [] }]))).toEqual([]);
  });

  it.each(["DbContext", "deleteBehavior", "ModelBuilder", "DbUpdateException", "EntityState"])(
    "DOTNET020: an entity named %s, a type of EF Core, only in a model with relationships",
    (name) => {
      const named: Entity = { name, attributes: [id] };
      const typeName = name.charAt(0).toUpperCase() + name.slice(1);

      expect(issuesOf(model([customer, named, order([], relation("customer"))]))).toEqual([{
        code: "DOTNET020",
        message:
          `Entity '${name}' has the C# type name '${typeName}', which 'Microsoft.EntityFrameworkCore' also declares. This model has relationships, and their generated tests refer to '${typeName}' by its simple name while importing that namespace; the reference would be ambiguous.`,
        path: "entities[1].name",
      }]);
      expect(issuesOf(model([customer, named, order([])]))).toEqual([]);
    },
  );

  it.each([...RELATIONSHIP_REFERENCED_TYPE_LOCATIONS])(
    "DOTNET017: %s as a root namespace segment or a plural, only in a model with relationships",
    (type, location) => {
      const segment = type.charAt(0).toLowerCase() + type.slice(1);
      const related = order([], relation("customer"));
      const named: Entity = { name: "Extra", plural: segment, attributes: [id] };
      const issue = (origin: string, path: string) => ({
        code: "DOTNET017",
        message:
          `Namespace segment '${type}' of ${origin} is also the type '${location}.${type}'. This model has relationships, and their generated code or tests refer to that type by its simple name; inside that namespace '${type}' would resolve to the namespace.`,
        path,
      });

      expect(issuesOf(model([customer, related], `io.example.${segment}`)))
        .toEqual([issue(`the root namespace 'Io.Example.${type}'`, "application.namespace")]);
      expect(issuesOf(model([customer, related, named]))).toEqual([issue("entity 'Extra'", "entities[2].name")]);
      expect(issuesOf(model([customer, order([]), named], `io.example.${segment}`))).toEqual([]);
    },
  );

  it("still checks the entities of a model whose root namespace is invalid", () => {
    const named: Entity = { name: "Extra", plural: "PersistenceTransaction", attributes: [id] };

    expect(issuesOf(model([customer, order([], relation("customer")), named], "1x")).map(({ code }) => code))
      .toEqual(["DOTNET002", "DOTNET017"]);
  });

  it("skips the segment of an entity with an invalid plural, which has its own code", () => {
    const named: Entity = { name: "Extra", plural: "1x", attributes: [id] };

    expect(issuesOf(model([customer, order([], relation("customer")), named])).map(({ code }) => code)).toEqual(["DOTNET021"]);
  });

  it("DOTNET015: accepts the names of the other types of an entity, which no provider of a relationship imports", () => {
    const named: Entity = { name: "CustomerMapper", attributes: [id] };

    expect(issuesOf(model([customer, named, order([], relation("customer"))]))).toEqual([]);
  });

  it("reports an invalid parent once, where it is declared", () => {
    const headless: Entity = { name: "Customer", attributes: [text("name")] };

    expect(issuesOf(model([headless, order([], relation("customer", headless))])).map(({ code, path }) => [code, path]))
      .toEqual([["DOTNET009", "entities.Customer.attributes"]]);
  });

  it("skips attributes and entities with invalid names, which have their own codes", () => {
    expect(issuesOf(model([customer, { name: "1x", attributes: [id] }, order([text("2y")], relation("customer"))]))
      .map(({ code }) => code).sort()).toEqual(["DOTNET006", "DOTNET011"]);
  });
});
