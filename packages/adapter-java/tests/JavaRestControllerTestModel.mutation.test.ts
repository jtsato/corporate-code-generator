import { describe, expect, it } from "vitest";
import type { ApplicationModel, Entity } from "@corporate-code-generator/core";
import { createJavaRelationshipCoreRestModels } from "../src/transformers/createJavaRelationshipCoreRestModels.js";
import { createJavaRestControllerTestModel } from "../src/transformers/createJavaRestControllerTestModel.js";
import { planJavaRelationshipNames } from "../src/validation/JavaRelationshipNamingPlan.js";

const NAMESPACE = "io.example";
const id = { name: "id", type: "uuid" as const, required: true, identifier: true };
const tier: Entity = { name: "Tier", attributes: [{ name: "id", type: "int32", required: true, identifier: true }] };
const relation = (name: string, required: boolean) => ({
  name,
  target: tier,
  cardinality: "many-to-one" as const,
  required,
  onDelete: "restrict" as const,
});

/** A child with the given optional relationships and, optionally, one plain attribute. */
function modelOf(relationshipNames: readonly string[], withAttribute: boolean) {
  const child: Entity = {
    name: "Note",
    attributes: [id, ...(withAttribute ? [{ name: "text", type: "string" as const, required: true }] : [])],
    relationships: relationshipNames.map((name) => relation(name, false)),
  };
  const application: ApplicationModel = { schemaVersion: "1.1", name: "shop", namespace: NAMESPACE, entities: [child, tier] };
  const relationships = createJavaRelationshipCoreRestModels(planJavaRelationshipNames(application).relationships, application, NAMESPACE);
  return createJavaRestControllerTestModel(child, NAMESPACE, undefined, undefined, relationships);
}

describe("createJavaRestControllerTestModel", () => {
  it("rejects an entity without identifier", () => {
    const ghost: Entity = { name: "Ghost", attributes: [{ name: "text", type: "string", required: true }] };
    expect(() => createJavaRestControllerTestModel(ghost, NAMESPACE)).toThrow(
      new Error("Cannot generate the REST controller test for entity 'Ghost' without an identifier."),
    );
  });

  it("names the response types", () => {
    expect(createJavaRestControllerTestModel(tier, NAMESPACE)).toMatchObject({
      responseType: "TierResponse",
      tombstoneResponseType: "TierTombstoneResponse",
    });
  });

  it("imports the identifier type of a relationship", () => {
    const [relationship] = createJavaRelationshipCoreRestModels(
      planJavaRelationshipNames({
        schemaVersion: "1.1",
        name: "shop",
        namespace: NAMESPACE,
        entities: [{ name: "Note", attributes: [id], relationships: [relation("tier", true)] }, tier],
      }).relationships,
      { schemaVersion: "1.1", name: "shop", namespace: NAMESPACE, entities: [tier] },
      NAMESPACE,
    );
    const model = createJavaRestControllerTestModel(tier, NAMESPACE, undefined, undefined, [
      { ...relationship!, identifierField: { ...relationship!.identifierField, import: "io.example.ids.TierId" } },
    ]);

    expect(model.imports).toContain("io.example.ids.TierId");
  });

  it("has no absent-field scenario when the only relationship is the only patchable field", () => {
    const [scenario] = modelOf(["first"], false).optionalRelationshipPatchScenarios;

    expect(scenario).not.toHaveProperty("absentBody");
    expect(scenario).not.toHaveProperty("absentCommandArguments");
    expect(scenario!.nullBody).toBe(String.raw`{\"firstId\":null}`);
  });

  it("sends the other relationship when the absent one is not the only patchable field", () => {
    const [first, second] = modelOf(["first", "second"], false).optionalRelationshipPatchScenarios;

    expect(first!.absentBody).toBe(String.raw`{\"secondId\":44}`);
    expect(second!.absentBody).toBe(String.raw`{\"firstId\":43}`);
  });

  it("sends the plain attribute when the absent relationship has no sibling", () => {
    const [scenario] = modelOf(["first"], true).optionalRelationshipPatchScenarios;

    expect(scenario!.absentBody).toBe(String.raw`{\"text\":\"sample\"}`);
  });
});
