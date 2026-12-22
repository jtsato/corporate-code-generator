import { describe, expect, it } from "vitest";

import { ModelLoader, ModelParser, type ApplicationModel } from "@corporate-code-generator/core";
import { NodeFileSystemReader } from "@corporate-code-generator/file-writer-node";

import { planRelationshipNames } from "../../packages/adapter-dotnet/src/naming/RelationshipNames.js";
import { DotNetApplicationTransformer } from "../../packages/adapter-dotnet/src/transformers/DotNetApplicationTransformer.js";
import { planJavaRelationshipMessages } from "../../packages/adapter-java/src/rules/JavaRelationshipMessagePlan.js";
import { planJavaSubResources } from "../../packages/adapter-java/src/rules/JavaRelationshipSubResourcePlan.js";
import { planJavaRelationshipNames } from "../../packages/adapter-java/src/validation/JavaRelationshipNamingPlan.js";

/** The .NET column is the property name; the Java column is snake case (ADR-134). */
const models: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [
  ["examples/customer-order-service/model.yaml", [["CustomerId", "customer_id"]]],
  ["tests/fixtures/java-relationship-names.json", [
    ["BillingCustomerId", "billing_customer_id"],
    ["ShippingCustomerId", "shipping_customer_id"],
  ]],
  ["tests/fixtures/java-relationships-chain-model.yaml", [
    ["RegionId", "region_id"],
    ["BillingCustomerId", "billing_customer_id"],
    ["ShippingCustomerId", "shipping_customer_id"],
    ["WarehouseId", "warehouse_id"],
  ]],
];

async function load(path: string): Promise<ApplicationModel> {
  return new ModelParser().parse(await new ModelLoader(new NodeFileSystemReader()).load(path) as never);
}

/** What the REST contract of both Golden Paths must agree on, plus the qualifier of the sub-resource. */
function contractsOf(application: ApplicationModel): { readonly dotnet: readonly unknown[]; readonly java: readonly unknown[] } {
  const subResources = planJavaSubResources(application);

  return {
    dotnet: planRelationshipNames(application).map((names) => ({
      json: names.jsonName,
      route: names.route,
      qualifier: names.operationName.slice(names.operationName.indexOf("PageBy") + "PageBy".length),
      identifierType: names.identifierType,
      required: names.required,
    })),
    java: planJavaRelationshipNames(application).relationships.map((names, index) => ({
      json: names.commandProperty,
      route: names.route,
      qualifier: /By(.+)UseCase$/.exec(subResources[index]!.useCaseType)![1],
      identifierType: names.identifierPrimitiveType,
      required: names.required,
    })),
  };
}

/** The conflicts of the relationships only: the .NET catalog keeps its own style for the other messages (ADR-135). */
function conflictsOf(application: ApplicationModel): { readonly dotnet: readonly unknown[]; readonly java: readonly unknown[] } {
  const isConflict = (key: string): boolean => /\.has-|-deleted$/.test(key);
  const [english, portuguese] = new DotNetApplicationTransformer().transform(application).webApi.localization.catalogs;

  return {
    dotnet: english!.entries.filter(({ key }) => isConflict(key)).map(({ key, text }) => ({
      key,
      en: text,
      ptBR: portuguese!.entries.find((entry) => entry.key === key)?.text,
    })),
    java: planJavaRelationshipMessages(application).filter(({ key }) => isConflict(key)),
  };
}

describe("relationship naming across Golden Paths", () => {
  it.each([
    ["examples/customer-order-service/model.yaml", 2],
    ["tests/fixtures/java-relationship-names.json", 3],
    ["tests/fixtures/java-relationships-chain-model.yaml", 7],
  ] as const)("agrees with Java on the key and both texts of every conflict of %s", async (path, count) => {
    const { dotnet, java } = conflictsOf(await load(path));

    expect(dotnet).toHaveLength(count);
    expect(dotnet).toEqual(java);
  });

  it.each(models)("agrees with Java on the contract of %s and keeps its own columns", async (path, columns) => {
    const application = await load(path);
    const { dotnet, java } = contractsOf(application);

    expect(dotnet).toHaveLength(columns.length);
    expect(dotnet).toEqual(java);
    expect(planRelationshipNames(application).map(({ column }) => column)).toEqual(columns.map(([column]) => column));
    expect(planJavaRelationshipNames(application).relationships.map(({ column }) => column)).toEqual(columns.map(([, column]) => column));
  });

  it.each([
    ["customer", "customerId", "CustomerId", "customer_id"],
    ["Parent", "parentId", "ParentId", "parent_id"],
    ["ship_to", "shipToId", "ShipToId", "ship_to_id"],
    ["APIKey", "aPIKeyId", "APIKeyId", "apikey_id"],
    ["customer2Ref", "customer2RefId", "Customer2RefId", "customer2_ref_id"],
  ])("agrees with Java on the contract of a relationship named %s", async (name, json, column, javaColumn) => {
    const application = await load("examples/customer-order-service/model.yaml");
    const renamed: ApplicationModel = {
      ...application,
      entities: application.entities.map((entity) => ({
        ...entity,
        ...(entity.relationships === undefined ? {} : { relationships: entity.relationships.map((relationship) => ({ ...relationship, name })) }),
      })),
    };
    const { dotnet, java } = contractsOf(renamed);

    expect(dotnet).toEqual(java);
    expect(conflictsOf(renamed).dotnet).toEqual(conflictsOf(renamed).java);
    expect(planRelationshipNames(renamed)[0]).toMatchObject({ jsonName: json, property: column, column });
    expect(planJavaRelationshipNames(renamed).relationships[0]).toMatchObject({ commandProperty: json, column: javaColumn });
  });
});
