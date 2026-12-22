import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { resolveJavaAssociationMapping } from "../src/rules/JavaAssociationMappingRule.js";
import { planJavaRelationshipFetch } from "../src/rules/JavaRelationshipFetchPlanRule.js";
import { compareText } from "../src/rules/compareText.js";
import { planJavaRelationshipLockOrder } from "../src/rules/JavaRelationshipLockOrderRule.js";
import { planJavaDeleteGuards } from "../src/rules/JavaRelationshipDeletePolicyRule.js";
import { javaDeletedParentMessageKey, javaHasChildrenMessageKey, planJavaRelationshipMessages } from "../src/rules/JavaRelationshipMessagePlan.js";
import { createJavaRelationshipPersistenceModels } from "../src/transformers/createJavaRelationshipPersistenceModels.js";

const id = { name: "id", type: "uuid" as const, identifier: true, required: true };
const customer: Entity = { name: "Customer", attributes: [id] };
const warehouse: Entity = { name: "Warehouse", attributes: [id] };
const relation = (name: string, target: Entity, required: boolean) => ({ name, target, cardinality: "many-to-one" as const, required, onDelete: "restrict" as const });
const order: Entity = { name: "Order", attributes: [id], relationships: [relation("shippingCustomer", customer, false), relation("billingCustomer", customer, true), relation("warehouse", warehouse, true)] };
const application = (entities: readonly Entity[]): ApplicationModel => ({ schemaVersion: "1.1", name: "shop", namespace: "io.example", entities });

describe("association mapping rule", () => {
  it("maps many-to-one lazily, uncascaded, optional only when not required", () => {
    expect(resolveJavaAssociationMapping("many-to-one", true)).toEqual({ annotation: "ManyToOne", fetch: "LAZY", optional: false, cascade: [] });
    expect(resolveJavaAssociationMapping("many-to-one", false)).toEqual({ annotation: "ManyToOne", fetch: "LAZY", optional: true, cascade: [] });
  });
  it("maps many-to-many as a lazy uncascaded Set (future cardinality)", () => {
    expect(resolveJavaAssociationMapping("many-to-many", false)).toEqual({ annotation: "ManyToMany", fetch: "LAZY", collectionType: "Set", cascade: [] });
  });
  it("rejects an unknown cardinality", () => {
    expect(() => resolveJavaAssociationMapping("one-to-many" as never, false)).toThrow("Unsupported association cardinality 'one-to-many'.");
  });
});

describe("text comparison", () => {
  it("orders by code unit and is zero only for equal text", () => {
    expect([compareText("a", "b"), compareText("b", "a"), compareText("a", "a"), compareText("B", "a")]).toEqual([-1, 1, 0, -1]);
  });
});

describe("fetch plan rule", () => {
  it("fetches every parent on each read method, sorted and without duplicates", () => {
    expect(planJavaRelationshipFetch(["warehouse", "customer", "customer"])).toEqual({
      entityGraphAttributePaths: ["customer", "warehouse"],
      readMethods: ["findById", "findAll(Predicate)", "findAll(Predicate, Pageable)"],
    });
  });
  it("overrides nothing for an entity without parents", () => {
    expect(planJavaRelationshipFetch([])).toEqual({ entityGraphAttributePaths: [], readMethods: [] });
  });
});

describe("lock order rule", () => {
  it("orders groups by table and relationships by property, batching relationships to one table", () => {
    const groups = planJavaRelationshipLockOrder([
      { property: "warehouse", targetTable: "warehouses" },
      { property: "shippingCustomer", targetTable: "customers" },
      { property: "billingCustomer", targetTable: "customers" },
    ]);
    expect(groups.map((group) => [group.targetTable, group.strategy, group.relationships.map((item) => item.property)])).toEqual([
      ["customers", "ordered-batch", ["billingCustomer", "shippingCustomer"]],
      ["warehouses", "single", ["warehouse"]],
    ]);
  });
  it("is independent of the declaration order", () => {
    const forward = planJavaRelationshipLockOrder([{ property: "b", targetTable: "y" }, { property: "a", targetTable: "x" }]);
    const reverse = planJavaRelationshipLockOrder([{ property: "a", targetTable: "x" }, { property: "b", targetTable: "y" }]);
    expect(forward).toEqual(reverse);
    expect(planJavaRelationshipLockOrder([])).toEqual([]);
  });
});

describe("delete policy rule", () => {
  it("guards every inbound relationship of the parent, by child table then property", () => {
    const inbound = [
      { childEntityName: "Order", childTable: "orders", property: "shippingCustomer", targetEntityName: "Customer" },
      { childEntityName: "Invoice", childTable: "invoices", property: "customer", targetEntityName: "Customer" },
      { childEntityName: "Order", childTable: "orders", property: "billingCustomer", targetEntityName: "Customer" },
      { childEntityName: "Order", childTable: "orders", property: "warehouse", targetEntityName: "Warehouse" },
    ];
    expect(planJavaDeleteGuards("Customer", inbound).map((guard) => `${guard.relationship.childTable}.${guard.relationship.property}`)).toEqual([
      "invoices.customer", "orders.billingCustomer", "orders.shippingCustomer",
    ]);
    expect(planJavaDeleteGuards("Nobody", inbound)).toEqual([]);
  });
});

describe("relationship message plan", () => {
  it("derives keys from the models", () => {
    expect(javaHasChildrenMessageKey("Customer", "Order")).toBe("customer.has-orders");
    expect(javaHasChildrenMessageKey("Customer", "OrderItem", "OrderLines")).toBe("customer.has-order-lines");
    expect(javaDeletedParentMessageKey("Order", "billingCustomer")).toBe("order.billing-customer-deleted");
  });
  it("adds nothing for a model without relationships", () => {
    expect(planJavaRelationshipMessages(application([customer, warehouse]))).toEqual([]);
  });
  it("lists entity, required-field, has-children and deleted-parent messages once each", () => {
    const messages = planJavaRelationshipMessages(application([order, customer, warehouse]));
    const keys = messages.map((message) => message.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual([
      "order.not-found", "order.already-exists",
      "customer.has-orders",
      "order.shipping-customer-deleted", "order.billingCustomerId.required", "order.billing-customer-deleted",
      "order.warehouseId.required", "warehouse.has-orders", "order.warehouse-deleted",
      "customer.not-found", "customer.already-exists", "warehouse.not-found", "warehouse.already-exists",
    ]);
    expect(messages).toEqual([
      { key: "order.not-found", en: "Order was not found.", ptBR: "Order: registro não encontrado." },
      { key: "order.already-exists", en: "Order already exists.", ptBR: "Order: registro já existe." },
      { key: "customer.has-orders", en: "Customer has active orders.", ptBR: "Customer: existem registros ativos de Order." },
      { key: "order.shipping-customer-deleted", en: "Order cannot be restored because its shipping customer is deleted.", ptBR: "Order: não é possível restaurar porque o registro de Customer foi excluído." },
      { key: "order.billingCustomerId.required", en: "billingCustomerId is required.", ptBR: "billingCustomerId é obrigatório." },
      { key: "order.billing-customer-deleted", en: "Order cannot be restored because its billing customer is deleted.", ptBR: "Order: não é possível restaurar porque o registro de Customer foi excluído." },
      { key: "order.warehouseId.required", en: "warehouseId is required.", ptBR: "warehouseId é obrigatório." },
      { key: "warehouse.has-orders", en: "Warehouse has active orders.", ptBR: "Warehouse: existem registros ativos de Order." },
      { key: "order.warehouse-deleted", en: "Order cannot be restored because its warehouse is deleted.", ptBR: "Order: não é possível restaurar porque o registro de Warehouse foi excluído." },
      { key: "customer.not-found", en: "Customer was not found.", ptBR: "Customer: registro não encontrado." },
      { key: "customer.already-exists", en: "Customer already exists.", ptBR: "Customer: registro já existe." },
      { key: "warehouse.not-found", en: "Warehouse was not found.", ptBR: "Warehouse: registro não encontrado." },
      { key: "warehouse.already-exists", en: "Warehouse already exists.", ptBR: "Warehouse: registro já existe." },
    ]);
  });
});

describe("relationship persistence models", () => {
  const build = () => createJavaRelationshipPersistenceModels(application([order, customer, warehouse]));

  it("is aligned with the entities and empty for entities without relationships", () => {
    const models = build();
    expect(models.map((model) => model.entityName)).toEqual(["Order", "Customer", "Warehouse"]);
    expect(createJavaRelationshipPersistenceModels(application([customer]))[0]).toMatchObject({ parents: [], lockGroups: [], deleteGuards: [], parentLockQueries: [], restoreGuards: [] });
  });
  it("maps every parent lazily with required controlling nullability and FK names", () => {
    const [orderModel] = build();
    expect(orderModel!.parents.map((parent) => [parent.property, parent.column, parent.foreignKey, parent.nullable, parent.mapping.fetch, parent.mapping.optional])).toEqual([
      ["shippingCustomer", "shipping_customer_id", "fk_orders_shipping_customer_id", true, "LAZY", true],
      ["billingCustomer", "billing_customer_id", "fk_orders_billing_customer_id", false, "LAZY", false],
      ["warehouse", "warehouse_id", "fk_orders_warehouse_id", false, "LAZY", false],
    ]);
    expect(orderModel!.fetch.entityGraphAttributePaths).toEqual(["billingCustomer", "shippingCustomer", "warehouse"]);
  });
  it("describes a parent completely, with the identifier import only when the type needs one", () => {
    const [orderModel] = build();
    expect(orderModel!.parents[2]).toEqual({
      property: "warehouse", commandProperty: "warehouseId", column: "warehouse_id", foreignKey: "fk_orders_warehouse_id", nullable: false,
      mapping: { annotation: "ManyToOne", fetch: "LAZY", optional: false, cascade: [] },
      targetEntityName: "Warehouse", targetType: "Warehouse", targetEntityType: "WarehouseEntity", targetPackageSegment: "warehouse", targetTable: "warehouses",
      targetRepositoryType: "WarehouseRepository", identifierType: "UUID", identifierPrimitiveType: "uuid", identifierName: "id", identifierImport: "java.util.UUID",
    });
    const sku: Entity = { name: "Sku", attributes: [{ name: "code", type: "int32", identifier: true, required: true }] };
    const line: Entity = { name: "Line", attributes: [id], relationships: [relation("sku", sku, true)] };
    const [lineModel, skuModel] = createJavaRelationshipPersistenceModels(application([line, sku]));
    expect(lineModel!.parents[0]).not.toHaveProperty("identifierImport");
    expect(skuModel!.parentLockQueries[0]!.query).toBe("select e from SkuEntity e where e.code = :code");
  });
  it("locks customers as one ordered batch before the single warehouse", () => {
    const [orderModel] = build();
    expect(orderModel!.lockGroups.map((group) => [group.targetTable, group.strategy, group.lockMethodName, group.parents.map((parent) => parent.property)])).toEqual([
      ["customers", "ordered-batch", "findAllByIdForUpdate", ["billingCustomer", "shippingCustomer"]],
      ["warehouses", "single", "findByIdForUpdate", ["warehouse"]],
    ]);
    expect(orderModel!.restoreGuards.map((guard) => guard.messageKey)).toEqual(["order.shipping-customer-deleted", "order.billing-customer-deleted", "order.warehouse-deleted"]);
  });
  it("guards every inbound relationship when the parent is deleted", () => {
    const [, customerModel, warehouseModel] = build();
    expect(customerModel!.deleteGuards.map((guard) => [guard.existsMethodName, guard.messageKey])).toEqual([
      ["existsActiveByBillingCustomerId", "customer.has-orders"],
      ["existsActiveByShippingCustomerId", "customer.has-orders"],
    ]);
    expect(customerModel!.deleteGuards[0]!.query).toBe("select count(child) > 0 from OrderEntity child where child.billingCustomer.id = :parentId and child.deletedAt is null and child.deletionScope = 'ACTIVE'");
    expect(warehouseModel!.deleteGuards.map((guard) => guard.existsMethodName)).toEqual(["existsActiveByWarehouseId"]);
  });
  it("describes a delete guard completely and batches a parent when any child repeats a relationship", () => {
    const [, customerModel] = build();
    expect(customerModel!.deleteGuards[0]).toEqual({
      childEntityName: "Order", childType: "Order", childPackageSegment: "order", childRepositoryType: "OrderRepository", property: "billingCustomer",
      existsMethodName: "existsActiveByBillingCustomerId", parentIdentifierType: "UUID", parentIdentifierImport: "java.util.UUID", query: "select count(child) > 0 from OrderEntity child where child.billingCustomer.id = :parentId and child.deletedAt is null and child.deletionScope = 'ACTIVE'",
      messageKey: "customer.has-orders", messageDefault: "Customer has active orders.",
    });
    const invoice: Entity = { name: "Invoice", attributes: [id], relationships: [relation("customer", customer, true)] };
    const mixed = createJavaRelationshipPersistenceModels(application([order, invoice, customer, warehouse]));
    expect(mixed[2]!.parentLockQueries.map((query) => query.methodName)).toEqual(["findByIdForUpdate", "findAllByIdForUpdate"]);
    const single = createJavaRelationshipPersistenceModels(application([invoice, customer]));
    expect(single[1]!.parentLockQueries.map((query) => query.methodName)).toEqual(["findByIdForUpdate"]);
  });
  it("fetches the whole chain of parents of parents", () => {
    const region: Entity = { name: "Region", attributes: [id] };
    const home: Entity = { name: "Home", attributes: [id], relationships: [relation("region", region, true)] };
    const visit: Entity = { name: "Visit", attributes: [id], relationships: [relation("home", home, true), relation("region", region, false)] };
    const chain = createJavaRelationshipPersistenceModels(application([visit, home, region]));
    expect(chain[0]!.fetch.entityGraphAttributePaths).toEqual(["home", "home.region", "region"]);
    expect(chain[1]!.fetch.entityGraphAttributePaths).toEqual(["region"]);
    expect(chain[2]!.fetch.entityGraphAttributePaths).toEqual([]);
  });
  it("declares the lock queries a parent needs, batching only for repeated relationships", () => {
    const [orderModel, customerModel, warehouseModel] = build();
    expect(customerModel!.parentLockQueries).toEqual([
      { methodName: "findByIdForUpdate", batch: false, query: "select e from CustomerEntity e where e.id = :id" },
      { methodName: "findAllByIdForUpdate", batch: true, query: "select e from CustomerEntity e where e.id in :ids order by e.id" },
    ]);
    expect(warehouseModel!.parentLockQueries.map((query) => query.methodName)).toEqual(["findByIdForUpdate"]);
    expect(orderModel!.parentLockQueries).toEqual([]);
  });
});
