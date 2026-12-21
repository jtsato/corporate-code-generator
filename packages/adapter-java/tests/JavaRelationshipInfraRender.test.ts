import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity, GenerationRequest } from "@corporate-code-generator/core";
import { JavaSpringCleanMultimoduleInfraDatabaseArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleInfraDatabaseArtifactProducer.js";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";

const templatePack = join(import.meta.dirname, "..", "..", "..", "template-packs", "java-spring-clean-multimodule");
const id = { name: "id", type: "uuid" as const, required: true, identifier: true };
const relation = (name: string, target: Entity, required: boolean) => ({ name, target, cardinality: "many-to-one" as const, required, onDelete: "restrict" as const });
const region: Entity = { name: "Region", attributes: [id, { name: "label", type: "string", required: true, unique: true }] };
const customer: Entity = { name: "Customer", audited: true, attributes: [id, { name: "name", type: "string", required: true }], relationships: [relation("region", region, true)] };
const warehouse: Entity = { name: "Warehouse", attributes: [{ ...id, type: "int32" }] };
const order: Entity = {
  name: "Order",
  audited: true,
  attributes: [id, { name: "total", type: "decimal", required: true }],
  relationships: [relation("customer", customer, true), relation("referrer", customer, false), relation("warehouse", warehouse, true)],
};
const modules = [{ id: "infra-database", requires: [] }];

function requestFor(entities: readonly Entity[]): GenerationRequest {
  const application: ApplicationModel = { schemaVersion: "1.1", name: "shop", namespace: "io.example", entities };
  return {
    application,
    profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules, options: [] },
    modules,
    options: new Map(),
  } as unknown as GenerationRequest;
}

async function render(entities: readonly Entity[]): Promise<ReadonlyMap<string, string>> {
  const manifest = readFileSync(join(templatePack, "manifest.yaml"), "utf8");
  const templates = new Map([...manifest.matchAll(/  - id: ([^\n]+)\n    module: [^\n]+\n    template: ([^\n]+)\n/g)].map((match) => [match[1]!.trim(), match[2]!.trim()] as const));
  const engine = new NunjucksTemplateEngine([templatePack]);
  const rendered = new Map<string, string>();
  for (const invocation of new JavaSpringCleanMultimoduleInfraDatabaseArtifactProducer().produce(requestFor(entities))) {
    const className = (invocation.outputVariables as Record<string, string> | undefined)?.className ?? invocation.templateId;
    rendered.set(`${invocation.templateId}:${className}`, await engine.render(templates.get(invocation.templateId)!, invocation.model));
  }
  return rendered;
}

describe("relationship persistence render", () => {
  it("maps associations lazily and never cascades, fetches eagerly or maps inverse collections", async () => {
    const files = await render([order, customer, region, warehouse]);
    const all = [...files.values()].join("\n");
    expect(all).not.toMatch(/FetchType\.EAGER|CascadeType|@OneToMany|@ManyToMany|TransactionTemplate|common\.relationship/);
    const entity = files.get("infra-database-persistence-entity:OrderEntity")!;
    expect(entity).toContain("@ManyToOne(fetch = FetchType.LAZY, optional = false)");
    expect(entity).toContain('@JoinColumn(name = "customer_id", nullable = false, foreignKey = @ForeignKey(name = "fk_orders_customer_id"))');
    expect(entity).toContain("@ManyToOne(fetch = FetchType.LAZY, optional = true)");
    expect(entity).toContain('@JoinColumn(name = "referrer_id", nullable = true, foreignKey = @ForeignKey(name = "fk_orders_referrer_id"))');
  });

  it("fetches the whole parent chain on every read and declares the parent locks", async () => {
    const files = await render([order, customer, region, warehouse]);
    const orders = files.get("infra-database-repository:OrderRepository")!;
    expect(orders).toContain('@EntityGraph(attributePaths = { "customer", "customer.region", "referrer", "referrer.region", "warehouse" })');
    expect(orders.match(/@EntityGraph/g)).toHaveLength(3);
    expect(orders).toContain("Optional<OrderEntity> findById(UUID id);");
    expect(orders).toContain("List<OrderEntity> findAll(Predicate predicate);");
    expect(orders).toContain("Page<OrderEntity> findAll(Predicate predicate, Pageable pageable);");
    expect(orders).toContain("boolean existsActiveByCustomerId(@Param(\"parentId\") UUID parentId);");
    const customers = files.get("infra-database-repository:CustomerRepository")!;
    expect(customers).toContain("@Lock(LockModeType.PESSIMISTIC_WRITE)");
    expect(customers).toContain('@Query("select e from CustomerEntity e where e.id in :ids order by e.id")');
    expect(customers).toContain("List<CustomerEntity> findAllByIdForUpdate(@Param(\"ids\") Collection<UUID> ids);");
    const warehouses = files.get("infra-database-repository:WarehouseRepository")!;
    expect(warehouses).toContain("Optional<WarehouseEntity> findByIdForUpdate(@Param(\"id\") Integer id);");
    expect(warehouses).not.toContain("findAllByIdForUpdate");
  });

  it("locks parents in table order, batching repeated targets, inside transactional writes", async () => {
    const provider = (await render([order, customer, region, warehouse])).get("infra-database-gateway-provider:OrderGatewayProvider")!;
    const create = provider.slice(provider.indexOf("public Order createWithRelationships("), provider.indexOf("public Order updateWithRelationships("));
    expect(provider).toContain("@Transactional\n    public Order createWithRelationships(CreateOrderCommand command)");
    expect(create.indexOf("lockAllCustomer(presentIds(customerId, referrerId))")).toBeGreaterThan(-1);
    expect(create.indexOf("lockAllCustomer(")).toBeLessThan(create.indexOf("lockWarehouse("));
    expect(create).toContain("CustomerEntity referrerParent = referrerId == null ? null : requireActive(findCustomer(customerParents, referrerId));");
    expect(provider).toContain("findAllByIdForUpdate(new TreeSet<>(ids))");
    expect(provider).toContain("private static List<UUID> presentIds(UUID... ids)");
    expect(provider).toContain("if (!customerParent.isActive()) { throw new ConflictException(\"order.customer-deleted\"");
    expect(provider).toContain("if (referrerParent != null && !referrerParent.isActive()) { throw new ConflictException(\"order.referrer-deleted\"");
  });

  it("guards every inbound relationship when a parent is deleted", async () => {
    const provider = (await render([order, customer, region, warehouse])).get("infra-database-gateway-provider:CustomerGatewayProvider")!;
    const remove = provider.slice(provider.indexOf("public void deleteById"), provider.indexOf("public List<Customer> findByFilter("));
    expect(remove).toContain("customerRepository.findByIdForUpdate(id)");
    expect(remove).toContain('if (orderRepository.existsActiveByCustomerId(id)) {\n            throw new ConflictException(\n                "customer.has-orders"');
    expect(remove).toContain('if (orderRepository.existsActiveByReferrerId(id)) {');
    expect(provider).toContain("@Transactional\n    public void deleteById(UUID id)");
  });

  it("seeds parents before children and keeps unrelated entities untouched", async () => {
    const files = await render([order, customer, region, warehouse]);
    const sql = files.get("infra-database-gateway-provider-relationship-test-fixture:OrderGatewayProviderTests")!;
    const tables = sql.split("\n").filter((line) => line.length > 0).map((line) => /INSERT INTO (\w+)/.exec(line)![1]);
    expect(tables).toEqual(["regions", "regions", "regions", "customers", "customers", "customers", "warehouses", "warehouses", "warehouses", "orders"]);
    expect(sql).toContain("deleted_at");
    const plain = (await render([region])).get("infra-database-gateway-provider:RegionGatewayProvider")!;
    expect(plain).not.toMatch(/ForUpdate|relationship|Transactional\n    public void deleteById/i);
  });

  it("uses command-based writes through the plain create and update for entities with parents", async () => {
    const provider = (await render([order, customer, region, warehouse])).get("infra-database-gateway-provider:OrderGatewayProvider")!;
    expect(provider).toContain("return createWithRelationships(new CreateOrderCommand(order.getId(), order.getTotal(), order.getCustomer().getId(), (order.getReferrer() == null ? null : order.getReferrer().getId()), order.getWarehouse().getId()));");
    expect(provider).toContain("new OrderEntity(command.id(), command.total(), now, now, customerParent, referrerParent, warehouseParent)");
    expect(provider).toContain("new OrderEntity(command.id(), command.totalProvided() ? command.total() : current.getTotal(), current.getCreatedAt(), now, customerParent, referrerParent, warehouseParent)");
  });

  it("reads the record without its parents before it locks them, so the lock returns fresh rows", async () => {
    const files = await render([order, customer, region, warehouse]);
    const repository = files.get("infra-database-repository:OrderRepository")!;
    expect(repository).toContain('@Query("select e from OrderEntity e where e.id = :id")\n    Optional<OrderEntity> findForWrite(@Param("id") UUID id);');
    const provider = files.get("infra-database-gateway-provider:OrderGatewayProvider")!;
    const restore = provider.slice(provider.indexOf("public void restoreById"), provider.indexOf("private BooleanExpression"));
    expect(restore).toContain("orderRepository.findForWrite(id)");
    expect(restore.indexOf("findForWrite")).toBeLessThan(restore.indexOf("lockAllCustomer"));
    expect(provider.match(/orderRepository\.findForWrite\(/g)).toHaveLength(3);
    expect(provider).not.toMatch(/existing = orderRepository\.findById|current = orderRepository\.findById/);
  });

  it("generates a container concurrency test that races each write against the parent delete without a test transaction", async () => {
    const files = await render([order, customer, region, warehouse]);
    const test = files.get("infra-database-gateway-provider-relationship-concurrency-test:OrderGatewayProviderConcurrencyIT")!;
    expect(test).toContain("@Transactional(propagation = Propagation.NOT_SUPPORTED)");
    expect(test).toContain("new PostgreSQLContainer(");
    expect(test).not.toContain("@Sql");
    for (const name of ["Customer", "Referrer", "Warehouse"]) {
      expect(test).toContain(`shouldNeverKeepAnActiveRecordUnderADeleted${name}WhenCreateRacesTheParentDelete`);
      expect(test).toContain(`shouldNeverRestoreARecordUnderADeleted${name}WhenRestoreRacesTheParentDelete`);
    }
    expect(test).toContain("new CyclicBarrier(2)");
    expect(test).toContain('JdbcTestUtils.deleteFromTables(jdbcTemplate, "orders", "warehouses", "customers", "regions")');
    expect(test).toContain("write.succeeded() && parentDelete.conflicted() || write.notFound() && parentDelete.succeeded()");
    expect(test).toContain("restore.succeeded() && parentDelete.conflicted() || restore.conflicted() && parentDelete.succeeded()");
    expect(test).toContain("parent.deletion_scope <> 'ACTIVE'");
    expect(files.get("infra-database-gateway-provider-relationship-integration-test:OrderGatewayProviderIT")).not.toContain("CyclicBarrier");
  });

  it("rejects seeding a relationship target whose identifier cannot take distinct fixtures", async () => {
    const flag: Entity = { name: "Flag", attributes: [{ ...id, type: "boolean" }] };
    const child: Entity = { name: "Mark", attributes: [id], relationships: [relation("flag", flag, true)] };
    await expect(render([child, flag])).rejects.toThrow("boolean identifier");
  });
});
