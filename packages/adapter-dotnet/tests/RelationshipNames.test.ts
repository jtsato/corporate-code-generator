import { describe, expect, it } from "vitest";

import type { ApplicationModel, Attribute, Entity, Relationship } from "@corporate-code-generator/core";

import { relationshipGeneratedTypeNames, relationshipTypeNames } from "../src/naming/GeneratedTypeNames.js";
import { planRelationshipNames, toRelationshipTypeSegment } from "../src/naming/RelationshipNames.js";
import { getPageByRelationshipEndpointName, relationshipCollectionPath } from "../src/naming/RestNames.js";

const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };
const customer: Entity = { name: "Customer", attributes: [id] };

function relation(name: string, target: Entity = customer, required = false): Relationship {
  return { name, target, cardinality: "many-to-one", required, onDelete: "restrict" };
}

function model(...entities: Entity[]): ApplicationModel {
  return { schemaVersion: "1.1", name: "orders", namespace: "io.example.sales", entities };
}

function order(...relationships: Relationship[]): Entity {
  return { name: "Order", attributes: [id], relationships };
}

describe("toRelationshipTypeSegment", () => {
  it.each([
    ["customer", "Customer"],
    ["Parent", "Parent"],
    ["billingCustomer", "BillingCustomer"],
    ["APIKey", "APIKey"],
    ["ship_to", "ShipTo"],
    ["ship__to_", "ShipTo"],
    ["line_2a", "Line2a"],
  ])("joins the words of %s", (name, segment) => {
    expect(toRelationshipTypeSegment(name)).toBe(segment);
  });
});

describe("relationship name helpers", () => {
  it("names the sub-resource types and where they are declared", () => {
    const names = relationshipTypeNames("Order", "Customer");

    expect(names).toEqual({
      getPageQuery: "GetOrderPageByCustomerQuery",
      getPageQueryValidator: "GetOrderPageByCustomerQueryValidator",
      getPageUseCaseInterface: "IGetOrderPageByCustomerUseCase",
      getPageUseCase: "GetOrderPageByCustomerUseCase",
    });
    expect(relationshipGeneratedTypeNames("Orders", names)).toEqual([
      { name: "GetOrderPageByCustomerQuery", location: "Core.Domains.Orders.Queries" },
      { name: "GetOrderPageByCustomerQueryValidator", location: "Core.Domains.Orders.Queries" },
      { name: "IGetOrderPageByCustomerUseCase", location: "Core.Domains.Orders.UseCases" },
      { name: "GetOrderPageByCustomerUseCase", location: "Core.Domains.Orders.UseCases" },
    ]);
  });

  it("names the operation and both forms of the route", () => {
    expect(getPageByRelationshipEndpointName("Order", "Customer")).toBe("GetOrderPageByCustomer");
    expect(relationshipCollectionPath("/customers", "/orders")).toBe("/customers/{id}/orders");
    expect(relationshipCollectionPath("/customers", "/orders", "billing-customer"))
      .toBe("/customers/{id}/relationships/billing-customer/orders");
  });
});

describe("planRelationshipNames", () => {
  it("plans every name of one relationship", () => {
    expect(planRelationshipNames(model(customer, order(relation("customer", customer, true))))).toEqual([{
      entityIndex: 1,
      relationshipIndex: 0,
      name: "customer",
      property: "CustomerId",
      jsonName: "customerId",
      column: "CustomerId",
      route: "/customers/{id}/orders",
      operationName: "GetOrderPageByCustomer",
      types: relationshipTypeNames("Order", "Customer"),
      targetName: "Customer",
      targetTypeName: "Customer",
      identifierType: "uuid",
      required: true,
    }]);
  });

  it("plans nothing for a model without relationships", () => {
    expect(planRelationshipNames(model(customer, order()))).toEqual([]);
    expect(planRelationshipNames(model(customer))).toEqual([]);
  });

  it("qualifies the route only of the relationships that share a parent", () => {
    const warehouse: Entity = { name: "Warehouse", attributes: [id] };
    const planned = planRelationshipNames(model(
      customer,
      warehouse,
      order(relation("billingCustomer"), relation("ship_to"), relation("warehouse", warehouse)),
    ));

    expect(planned.map(({ relationshipIndex, property, route }) => [relationshipIndex, property, route])).toEqual([
      [0, "BillingCustomerId", "/customers/{id}/relationships/billing-customer/orders"],
      [1, "ShipToId", "/customers/{id}/relationships/ship-to/orders"],
      [2, "WarehouseId", "/warehouses/{id}/orders"],
    ]);
  });

  it("uses explicit plurals, upper-cases type names and takes the type of the parent's identifier", () => {
    const parent: Entity = {
      name: "person",
      plural: "folks",
      attributes: [{ name: "label", type: "string", required: true, identifier: false }, { ...id, name: "code", type: "int64" }],
    };
    const child: Entity = { name: "orderItem", plural: "OrderLines", attributes: [id], relationships: [relation("owner", parent)] };

    expect(planRelationshipNames(model(parent, child))[0]).toMatchObject({
      route: "/folks/{id}/order-lines",
      operationName: "GetOrderItemPageByOwner",
      targetTypeName: "Person",
      identifierType: "int64",
      required: false,
    });
  });

  it.each<[string, ApplicationModel]>([
    ["an invalid relationship name", model(customer, order(relation("1x")))],
    ["an invalid child name", model(customer, { ...order(relation("customer")), name: "1x" })],
    ["an invalid child plural", model(customer, { ...order(relation("customer")), plural: "1x" })],
    ["an invalid parent name", model(order(relation("customer", { ...customer, name: "1x" })))],
    ["an invalid parent plural", model(order(relation("customer", { ...customer, plural: "1x" })))],
    ["a parent without an identifier", model(order(relation("customer", { ...customer, attributes: [] })))],
    ["a parent with two identifiers", model(order(relation("customer", { ...customer, attributes: [id, { ...id, name: "code" }] })))],
  ])("leaves out a relationship with %s", (_, application) => {
    expect(planRelationshipNames(application)).toEqual([]);
  });
});
