import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { JavaImportCollector } from "../src/model/JavaImportCollector.js";
import { createJavaRelationshipPersistenceModels } from "../src/transformers/createJavaRelationshipPersistenceModels.js";
import { createJavaRelationshipProviderModel } from "../src/transformers/createJavaRelationshipProviderModel.js";
import { createJavaRelationshipProviderTestModel } from "../src/transformers/createJavaRelationshipProviderTestModel.js";
import { createJavaRelationshipRepositoryMethods } from "../src/transformers/createJavaRelationshipRepositoryMethods.js";

/**
 * The expected models are reviewed fixtures: the Java they describe was generated into a
 * scratch project and run with Maven (H2 provider tests) before they were recorded, and the
 * structural properties are asserted separately in JavaRelationshipInfraRender.test.ts.
 */
const expected = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "java-relationship-persistence-models.json"), "utf8")) as Record<string, unknown>;

const id = { name: "id", type: "uuid" as const, required: true, identifier: true };
const relation = (name: string, target: Entity, required: boolean) => ({ name, target, cardinality: "many-to-one" as const, required, onDelete: "restrict" as const });
const region: Entity = { name: "Region", attributes: [id, { name: "label", type: "string", required: true, unique: true }] };
const customer: Entity = { name: "Customer", audited: true, attributes: [id, { name: "name", type: "string", required: true }], relationships: [relation("region", region, true)] };
const warehouse: Entity = { name: "Warehouse", attributes: [{ ...id, type: "int32" }] };
const order: Entity = { name: "Order", audited: true, attributes: [id, { name: "total", type: "decimal", required: true }], relationships: [relation("customer", customer, true), relation("referrer", customer, false), relation("warehouse", warehouse, true)] };
const application: ApplicationModel = { schemaVersion: "1.1", name: "shop", namespace: "io.example", entities: [order, customer, region, warehouse] };
const modelsOf = () => createJavaRelationshipPersistenceModels(application);
const roundTrip = (value: unknown): unknown => JSON.parse(JSON.stringify(value ?? null));

describe.each(application.entities.map((entity, index) => [entity.name, index] as const))("relationship models of %s", (name, index) => {
  it("describes the provider", () => {
    const models = modelsOf();
    const imports = new JavaImportCollector();
    const model = createJavaRelationshipProviderModel(application, index, models, "io.example", imports);
    expect(roundTrip({ model, imports: imports.values() })).toEqual(expected[`provider:${name}`]);
  });

  it("describes the repository methods", () => {
    const models = modelsOf();
    const entity = application.entities[index]!;
    const imports = new JavaImportCollector();
    const methods = createJavaRelationshipRepositoryMethods(models, index, entity.attributes[0]!.type === "int32" ? "Integer" : "UUID", "id", imports);
    expect(roundTrip({ methods, imports: imports.values() })).toEqual(expected[`repo:${name}`]);
  });

  it("describes the provider test only for entities with parents", () => {
    const models = modelsOf();
    if (models[index]!.parents.length === 0) {
      expect(expected[`test:${name}`]).toBeUndefined();
      return;
    }
    expect(roundTrip(createJavaRelationshipProviderTestModel(application, index, "io.example", models))).toEqual(expected[`test:${name}`]);
  });
});
