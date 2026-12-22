import { describe, expect, it } from "vitest";

import { compareChecks, deletedParentConflict, hasChildrenConflict } from "../src/rules/RelationshipGuardRules.js";

describe("relationship conflicts", () => {
  it("name the children of a parent by their collection, in words", () => {
    expect(hasChildrenConflict("LedgerAccount", "OrderItem", "OrderItems")).toEqual({
      kind: "has-children",
      key: "ledgeraccount.has-order-items",
      message: "LedgerAccount has active order items.",
      childTypeName: "OrderItem",
      parentTypeName: "LedgerAccount",
    });
    expect(hasChildrenConflict("Person", "Child", "Children").key).toBe("person.has-children");
  });

  it("name the deleted parent of a child by the relationship, in words", () => {
    expect(deletedParentConflict("OrderItem", "BillingCustomer", "Customer")).toEqual({
      kind: "deleted-parent",
      key: "orderitem.billing-customer-deleted",
      message: "OrderItem cannot be restored because its billing customer is deleted.",
      childTypeName: "OrderItem",
      parentTypeName: "Customer",
    });
  });
});

describe("the order of the relationship checks", () => {
  it("is by table, then by foreign key, both ordinal", () => {
    const checks = [
      { table: "regions", foreignKey: "aId" },
      { table: "customers", foreignKey: "shippingCustomerId" },
      { table: "customers", foreignKey: "billingCustomerId" },
      { table: "customers", foreignKey: "ZId" },
    ];

    expect([...checks].sort(compareChecks).map(({ foreignKey }) => foreignKey))
      .toEqual(["ZId", "billingCustomerId", "shippingCustomerId", "aId"]);
    expect([...checks].reverse().sort(compareChecks)).toEqual([...checks].sort(compareChecks));
    expect(compareChecks(checks[0]!, checks[0]!)).toBe(0);
  });
});
