import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity, GenerationRequest, TemplateInvocation } from "@corporate-code-generator/core";
import { JavaSpringCleanMultimoduleConfigurationArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleConfigurationArtifactProducer.js";
import { JavaSpringCleanMultimoduleCoreArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleCoreArtifactProducer.js";
import { JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer } from "../src/generation/JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer.js";
import { planJavaSubResources } from "../src/rules/JavaRelationshipSubResourcePlan.js";
import { createJavaRelationshipHttpTestModel } from "../src/transformers/createJavaRelationshipHttpTestModel.js";
import { NunjucksTemplateEngine } from "../../template-engine-nunjucks/src/index.js";

const templatePack = join(import.meta.dirname, "..", "..", "..", "template-packs", "java-spring-clean-multimodule");
const id = { name: "id", type: "uuid" as const, required: true, identifier: true };
const relation = (name: string, target: Entity, required: boolean) => ({ name, target, cardinality: "many-to-one" as const, required, onDelete: "restrict" as const });
const customer: Entity = { name: "Customer", attributes: [id, { name: "name", type: "string", required: true }] };
const order: Entity = { name: "Order", attributes: [id, { name: "total", type: "decimal", required: true }], relationships: [relation("customer", customer, true)] };
const twice: Entity = { name: "Invoice", audited: true, attributes: [id], relationships: [relation("billing", customer, true), relation("shipping", customer, false)] };
const modules = ["build", "core", "entrypoints-rest", "infra-database", "configuration"].map((moduleId) => ({ id: moduleId, requires: [] }));

function application(entities: readonly Entity[]): ApplicationModel {
  return { schemaVersion: "1.1", name: "shop", namespace: "io.example", entities };
}

function requestFor(model: ApplicationModel): GenerationRequest {
  return {
    application: model,
    profile: { id: "java-spring-clean-multimodule", version: "0.1.0", technology: { language: "java", languageVersion: "25" }, architecture: { style: "clean-architecture" }, templatePack: { id: "java-spring-clean-multimodule", version: "0.1.0" }, modules },
    modules,
    options: new Map(),
  } as unknown as GenerationRequest;
}

async function render(invocations: readonly TemplateInvocation[]): Promise<ReadonlyMap<string, string>> {
  const manifest = readFileSync(join(templatePack, "manifest.yaml"), "utf8");
  const templates = new Map([...manifest.matchAll(/  - id: ([^\n]+)\n    module: [^\n]+\n    template: ([^\n]+)\n/g)].map((match) => [match[1]!.trim(), match[2]!.trim()] as const));
  const engine = new NunjucksTemplateEngine([templatePack]);
  const rendered = new Map<string, string>();
  for (const invocation of invocations) {
    const className = (invocation.outputVariables as Record<string, string> | undefined)?.className ?? invocation.templateId;
    rendered.set(`${invocation.templateId}:${className}`, await engine.render(templates.get(invocation.templateId)!, invocation.model));
  }
  return rendered;
}

describe("sub-resource plan", () => {
  it("names one read-only collection below each parent", () => {
    const [plan] = planJavaSubResources(application([order, customer]));
    expect(plan).toMatchObject({
      childType: "Order", parentType: "Customer", route: "/customers/{id}/orders", filterField: "customerId",
      useCaseType: "FindOrdersByCustomerUseCase", interactorType: "FindOrdersByCustomerUseCaseInteractor",
      parentUseCaseType: "FindCustomerByIdUseCase", childUseCaseType: "FindOrdersByFilterPageUseCase",
      controllerType: "CustomerOrdersController", beanMethodName: "findOrdersByCustomerUseCase",
    });
  });

  it("qualifies the route and the names when two relationships point at one target", () => {
    const plans = planJavaSubResources(application([twice, customer]));
    expect(plans.map((plan) => plan.route)).toEqual(["/customers/{id}/relationships/billing/invoices", "/customers/{id}/relationships/shipping/invoices"]);
    expect(plans.map((plan) => plan.controllerType)).toEqual(["BillingInvoicesController", "ShippingInvoicesController"]);
    expect(new Set(plans.map((plan) => plan.useCaseType)).size).toBe(2);
  });

  it("plans nothing for a model without relationships", () => {
    expect(planJavaSubResources(application([customer]))).toEqual([]);
  });
});

describe("sub-resource render", () => {
  it("looks the parent up before listing and cannot be widened by the caller's filter", async () => {
    const files = await render(new JavaSpringCleanMultimoduleCoreArtifactProducer().produce(requestFor(application([order, customer]))));
    const interactor = files.get("core-find-usecase-by-parent-interactor:FindOrdersByCustomerUseCaseInteractor")!;
    expect(interactor.indexOf("findParent.execute(customerId)")).toBeGreaterThan(interactor.indexOf("pageRequest == null"));
    expect(interactor.indexOf("findParent.execute(customerId)")).toBeLessThan(interactor.indexOf("findChildren.execute("));
    expect(interactor).toContain('FilterCondition.of("customerId", FilterOperator.EQUALS, String.valueOf(customerId))');
    expect(interactor).toContain("FilterGroup.of(FilterGroupOperator.AND, List.of(ofParent), callerGroups)");
    expect(files.get("core-find-usecase-by-parent:FindOrdersByCustomerUseCase")).toContain("PageResult<Order> execute(UUID customerId, FilterExpression filterExpression, PageRequest pageRequest);");
    const tests = files.get("core-find-usecase-by-parent-interactor-test:FindOrdersByCustomerUseCaseInteractorTests")!;
    expect(tests).toContain("shouldReportAMissingParentWithoutListingRecords");
    expect(tests).toContain("shouldCombineTheParentConditionWithTheCallersFilter");
  });

  it("documents the sub-resource route in the controller", async () => {
    const files = await render(new JavaSpringCleanMultimoduleEntrypointsRestArtifactProducer().produce(requestFor(application([order, customer]))));
    const controller = files.get("entrypoints-rest-sub-resource-controller:CustomerOrdersController")!;
    expect(controller).toContain('@RequestMapping("/customers/{id}/orders")');
    expect(controller).toContain('@PathVariable("id") UUID customerId');
    expect(controller).toContain('@ApiResponse(responseCode = "404", description = "Customer not found"');
    expect(controller).toContain("findOrdersByCustomerUseCase.execute(customerId, expression, pageRequest)");
    expect(controller).toContain("OrderRestFilterDefinition.create()");
    expect(files.get("entrypoints-rest-sub-resource-controller-test:CustomerOrdersControllerTests")).toContain("reset(findOrdersByCustomerUseCase)");
  });

  it("wires the provider dependencies, the sub-resource bean and the derived messages", async () => {
    const files = await render(new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(application([twice, order, customer]))));
    const invoice = files.get("configuration-domain-wiring:InvoiceConfiguration")!;
    expect(invoice).toContain("InvoiceRepository invoiceRepository, CustomerRepository customerRepository, GetLocalDateTime getLocalDateTime) {");
    expect(invoice).toContain("new InvoiceGatewayProvider(invoiceRepository, customerRepository, getLocalDateTime)");
    expect(invoice).toContain("public FindInvoicesByBillingUseCase findInvoicesByBillingUseCase(FindCustomerByIdUseCase findCustomerByIdUseCase, FindInvoicesByFilterPageUseCase findInvoicesByFilterPageUseCase)");
    expect(invoice).not.toMatch(/CreateInvoiceUseCase createInvoiceUseCase\([^)]*GetLocalDateTime/);
    const customerWiring = files.get("configuration-domain-wiring:CustomerConfiguration")!;
    expect(customerWiring).toMatch(/new CustomerGatewayProvider\(customerRepository, (order|invoice)Repository, (order|invoice)Repository\)/);
    expect(customerWiring).toContain("InvoiceRepository invoiceRepository");
    expect(customerWiring).toContain("OrderRepository orderRepository");
    const english = files.get("configuration-messages:configuration-messages")!;
    const portuguese = files.get("configuration-messages-pt-br:configuration-messages-pt-br")!;
    expect(english).toContain("customer.has-orders=Customer has active orders.");
    expect(english).toContain("order.customerId.required=customerId is required.");
    expect(portuguese).toContain("order.customer-deleted=Order: não é possível restaurar porque o registro de Customer foi excluído.");
    expect(english).toContain("wallet.not-found=Wallet was not found.");
  });

  it("keeps the static catalogue untouched for a model without relationships", async () => {
    const files = await render(new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(application([customer]))));
    const english = files.get("configuration-messages:configuration-messages")!;
    expect(english.trim().split("\n")).toHaveLength(8);
    expect(english).not.toContain("has-");
    const wiring = files.get("configuration-domain-wiring:CustomerConfiguration")!;
    expect(wiring).not.toContain("subResource");
    expect(wiring).toContain("new CustomerGatewayProvider(customerRepository)");
  });

  it("generates the HTTP relationship test for entities with parents only", () => {
    const names = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(application([order, customer])))
      .filter((invocation) => invocation.templateId === "configuration-http-relationship-test")
      .map((invocation) => (invocation.outputVariables as { className: string }).className);
    expect(names).toEqual(["OrderHttpRelationshipTests"]);
    const standard = new JavaSpringCleanMultimoduleConfigurationArtifactProducer().produce(requestFor(application([order, customer])))
      .filter((invocation) => invocation.templateId === "configuration-http-create-test")
      .map((invocation) => (invocation.outputVariables as { className: string }).className);
    expect(standard).toEqual(["CustomerHttpCreateTests"]);
  });
});

describe("relationship HTTP test model", () => {
  it("creates every target in dependency order and cleans up the child first", () => {
    const region: Entity = { name: "Region", attributes: [id, { name: "label", type: "string", required: true }] };
    const home: Entity = { name: "Home", attributes: [id], relationships: [relation("region", region, true)] };
    const visit: Entity = { name: "Visit", attributes: [id], relationships: [relation("home", home, true)] };
    const model = createJavaRelationshipHttpTestModel(application([visit, home, region]), 0, "io.example");

    expect(model.parentSteps.map((step) => step.path)).toEqual(["/regions", "/homes"]);
    expect(model.repositories.map((repository) => repository.type)).toEqual(["VisitRepository", "HomeRepository", "RegionRepository"]);
    expect(model.subResourcePath).toBe(`/homes/${model.parentId}/visits`);
    expect(model.hasChildMessageKey).toBe("home.has-visits");
    expect(JSON.parse(JSON.parse(model.parentSteps[1]!.bodyLiteral) as string)).toMatchObject({ regionId: expect.any(String) });
  });

  it("rejects an entity without relationships", () => {
    expect(() => createJavaRelationshipHttpTestModel(application([customer]), 0, "io.example")).toThrow("without relationships");
  });
});
