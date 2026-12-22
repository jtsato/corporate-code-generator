import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity, EntityRelationship, PrimitiveType } from "@corporate-code-generator/core";
import { JavaTestFixtureValueResolver, type JavaTestFixtureValue } from "../src/fixtures/JavaTestFixtureValueResolver.js";
import { JavaImportCollector } from "../src/model/JavaImportCollector.js";
import { planJavaSubResources } from "../src/rules/JavaRelationshipSubResourcePlan.js";
import {
  createJavaDomainFixtureExpression,
  createJavaRelationshipCoreRestModels,
} from "../src/transformers/createJavaRelationshipCoreRestModels.js";
import { createJavaRelationshipHttpTestModel } from "../src/transformers/createJavaRelationshipHttpTestModel.js";
import { createJavaRelationshipPersistenceModels } from "../src/transformers/createJavaRelationshipPersistenceModels.js";
import { createJavaRelationshipProviderModel } from "../src/transformers/createJavaRelationshipProviderModel.js";
import { createJavaRelationshipProviderTestModel } from "../src/transformers/createJavaRelationshipProviderTestModel.js";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";

const NAMESPACE = "io.example";
const identifier = (type: PrimitiveType) => ({ name: "id", type, required: true, identifier: true });
const relation = (name: string, target: Entity, required: boolean): EntityRelationship => ({
  name,
  target,
  cardinality: "many-to-one",
  required,
  onDelete: "restrict",
});
const applicationOf = (entities: Entity[]): ApplicationModel => ({
  schemaVersion: "1.1",
  name: "shop",
  namespace: NAMESPACE,
  entities,
});
const planOf = (application: ApplicationModel) => planJavaRelationshipNames(application).relationships;

const team: Entity = { name: "Team", attributes: [identifier("int32")] };
const agent: Entity = {
  name: "Agent",
  attributes: [identifier("int64"), { name: "quota", type: "decimal", required: true }],
  relationships: [relation("team", team, true), relation("backup", team, false)],
};
const ticket: Entity = {
  name: "Ticket",
  attributes: [identifier("int32"), { name: "title", type: "string", required: true }],
  relationships: [relation("reviewer", agent, false), relation("owner", agent, true)],
};
const carrier: Entity = { name: "Carrier", attributes: [identifier("uuid")] };
const shipment: Entity = {
  name: "Shipment",
  attributes: [identifier("uuid")],
  relationships: [relation("carrier", carrier, true)],
};
const desk = applicationOf([shipment, ticket, agent, team, carrier]);

class MarkerResolver extends JavaTestFixtureValueResolver {
  public override resolve(type: PrimitiveType, occurrenceIndex: number): JavaTestFixtureValue {
    return { javaExpression: `marker(${type},${occurrenceIndex})`, jsonLiteral: "0" };
  }
}

describe("createJavaDomainFixtureExpression", () => {
  const fixtureOf = (target: Entity, application: ApplicationModel = desk) => {
    const imports = new JavaImportCollector();
    const expression = createJavaDomainFixtureExpression(target, application, planOf(application), NAMESPACE, imports);
    return { expression, imports: imports.values() };
  };

  it("builds required parents, passes null to optional ones and imports attribute types", () => {
    const { expression, imports } = fixtureOf(agent);
    expect(expression).toBe('new Agent(42L, new BigDecimal("124.45"), new Team(43), null)');
    expect(imports).toContain("java.math.BigDecimal");
  });

  it("uses the supplied fixture resolver", () => {
    const expression = createJavaDomainFixtureExpression(team, desk, planOf(desk), NAMESPACE, new JavaImportCollector(), {
      fixtureResolver: new MarkerResolver(),
    });
    expect(expression).toBe("new Team(marker(int32,0))");
  });

  it("rejects a target or a nested parent missing from the application", () => {
    const stray: Entity = { name: "Stray", attributes: [identifier("uuid")] };
    expect(() => fixtureOf(stray)).toThrow(new Error("Relationship target 'Stray' does not exist in the application model."));

    const orphaned = applicationOf([agent]);
    const plan = planOf(desk).filter((name) => name.entityIndex === 2).map((name) => ({ ...name, entityIndex: 0 }));
    expect(() => createJavaDomainFixtureExpression(agent, orphaned, plan, NAMESPACE, new JavaImportCollector())).toThrow(
      new Error("Relationship target 'Team' does not exist in the application model."),
    );
  });

  it("rejects a relationship whose target is not in the application", () => {
    const [first] = planOf(desk);
    expect(() => createJavaRelationshipCoreRestModels([{ ...first!, targetEntityName: "Nowhere" }], desk, NAMESPACE)).toThrow(
      new Error("Relationship target 'Nowhere' does not exist in the application model."),
    );
  });

  it("declares no import for an identifier type that needs none", () => {
    const [model] = createJavaRelationshipCoreRestModels(
      planOf(desk).filter((name) => name.targetEntityName === "Team"),
      desk,
      NAMESPACE,
    );
    expect(model!.identifierField).not.toHaveProperty("import");
  });
});

describe("planJavaSubResources", () => {
  it("omits the parent identifier import when the type needs none", () => {
    const plans = planJavaSubResources(desk);
    expect(plans.find((plan) => plan.parentType === "Team")).not.toHaveProperty("parentIdentifierImport");
    expect(plans.find((plan) => plan.parentType === "Carrier")!.parentIdentifierImport).toBe("java.util.UUID");
  });
});

describe("createJavaRelationshipHttpTestModel", () => {
  const build = () => createJavaRelationshipHttpTestModel(desk, 1, NAMESPACE);

  it("describes only the relationships of the tested entity", () => {
    const model = build();
    expect(model.relationships).toEqual([
      { jsonName: "reviewerId", parentId: "43" },
      { jsonName: "ownerId", parentId: "43" },
    ]);
    expect(model.requiredRelationship).toEqual({ jsonName: "ownerId" });
    expect(model.optionalRelationship).toEqual({ jsonName: "reviewerId" });
  });

  it("creates each ancestor once, parents first, with the identifiers of its own parents", () => {
    const model = build();
    expect(model.parentSteps).toEqual([
      { path: "/teams", bodyLiteral: JSON.stringify(JSON.stringify({ id: 43 })) },
      {
        path: "/agents",
        bodyLiteral: JSON.stringify(JSON.stringify({ id: 43, quota: 124.45, teamId: 43, backupId: 43 })),
      },
    ]);
  });

  it("omits the optional relationship scenarios when every relationship is required", () => {
    const required = createJavaRelationshipHttpTestModel(desk, 0, NAMESPACE);
    expect(required).not.toHaveProperty("optionalRelationship");
    expect(required).not.toHaveProperty("patchAttribute");
    expect(required.requiredRelationship).toEqual({ jsonName: "carrierId" });
  });

  it("omits the required relationship scenario when every relationship is optional", () => {
    const loose: Entity = { name: "Loose", attributes: [identifier("uuid")], relationships: [relation("carrier", carrier, false)] };
    const optional = createJavaRelationshipHttpTestModel(applicationOf([loose, carrier]), 0, NAMESPACE);
    expect(optional).not.toHaveProperty("requiredRelationship");
  });
});

describe("createJavaRelationshipPersistenceModels", () => {
  it("stops a fetch path when a relationship cycle returns to a visited entity", () => {
    const alpha: Entity = { name: "Alpha", attributes: [identifier("uuid")] };
    const beta: Entity = { name: "Beta", attributes: [identifier("uuid")], relationships: [relation("alpha", alpha, false)] };
    Object.assign(alpha, { relationships: [relation("beta", beta, false)] });

    const models = createJavaRelationshipPersistenceModels(applicationOf([alpha, beta]));

    expect(models.map((model) => model.fetch!.entityGraphAttributePaths)).toEqual([
      ["beta", "beta.alpha"],
      ["alpha", "alpha.beta"],
    ]);
  });
});

describe("createJavaRelationshipPersistenceModels delete guards", () => {
  it("omits the parent identifier import when the type needs none", () => {
    const guards = createJavaRelationshipPersistenceModels(desk).flatMap((model) => model.deleteGuards);
    const counted = guards.filter((guard) => guard.parentIdentifierType === "Integer");
    expect(counted.length).toBeGreaterThan(0);
    for (const guard of counted) expect(guard).not.toHaveProperty("parentIdentifierImport");
  });
});

describe("createJavaRelationshipProviderModel", () => {
  const region: Entity = { name: "Region", attributes: [identifier("uuid")] };
  const store: Entity = {
    name: "Store",
    attributes: [identifier("int32")],
    relationships: [relation("region", region, true)],
  };
  const application = applicationOf([{ ...region, audited: true }, store]);
  const provider = (index: number) => {
    const models = createJavaRelationshipPersistenceModels(application);
    const imports = new JavaImportCollector();
    const model = createJavaRelationshipProviderModel(application, index, models, NAMESPACE, imports)!;
    return { model, imports: imports.values() };
  };

  it("imports the parent identifier type the child itself does not use", () => {
    expect(provider(1).imports).toContain("java.util.UUID");
  });

  it("gives an audited entity that only guards deletion no time provider", () => {
    const { model, imports } = provider(0);
    expect(model.dependencies.map((dependency) => dependency.type)).toEqual(["StoreRepository"]);
    expect(imports).not.toContain("io.example.core.common.time.GetLocalDateTime");
  });
});

describe("createJavaRelationshipProviderTestModel", () => {
  it("describes no relationships for an entity that is only a parent", () => {
    const region: Entity = { name: "Region", attributes: [identifier("uuid")] };
    const store: Entity = { name: "Store", attributes: [identifier("int32")], relationships: [relation("region", region, true)] };
    const application = applicationOf([region, store]);
    const models = createJavaRelationshipPersistenceModels(application);

    expect(createJavaRelationshipProviderTestModel(application, 0, NAMESPACE, models).relationships).toEqual([]);
  });

  const testModel = (entities: Entity[], index: number) => {
    const application = applicationOf(entities);
    return createJavaRelationshipProviderTestModel(application, index, NAMESPACE, createJavaRelationshipPersistenceModels(application));
  };

  it("quotes date and datetime seed values", () => {
    const calendar: Entity = { name: "Calendar", attributes: [identifier("date"), { name: "opened", type: "datetime", required: true }] };
    const event: Entity = {
      name: "Event",
      attributes: [identifier("uuid")],
      relationships: [relation("calendar", calendar, true)],
    };
    const model = testModel([calendar, event], 1);

    const literals = new Map(model.sqlRows[0]!.columns.map((column) => [column.columnName, column.sqlLiteral]));
    expect(literals.get("id")).toMatch(/^'\d{4}-\d{2}-\d{2}'$/);
    expect(literals.get("opened")).toMatch(/^'\d{4}-\d{2}-\d{2}T[^']+'$/);
  });

  it("imports the parent identifier type and keeps no attribute for an identifier-only child", () => {
    const owner: Entity = { name: "Owner", attributes: [identifier("uuid")] };
    const pet: Entity = { name: "Pet", attributes: [identifier("int32")], relationships: [relation("owner", owner, true)] };
    const model = testModel([owner, pet], 1);

    expect(model.imports).toContain("java.util.UUID");
    expect(model).not.toHaveProperty("patchKeepArguments");
  });
});
