import { describe, expect, it, vi } from "vitest";
import { GenerationPlanner, ModelParser, ModelSchemaRegistry, SemanticValidationError, UnsupportedModelCapabilityError, type ApplicationModelDocument, type GenerationArtifactProducer, type GenerationRequest, type TemplateEngine } from "../src/index.js";

const attribute = { name: "id", type: "uuid" as const };
const relation = { name: "owner", target: "Owner", cardinality: "many-to-one" };
function document(): ApplicationModelDocument {
  return { schemaVersion: "1.1", application: { name: "app" }, entities: [
    { name: "Item", attributes: [attribute], relationships: [relation] },
    { name: "Owner", attributes: [attribute] },
  ] };
}
function issues(doc: ApplicationModelDocument) {
  try { new ModelParser().parse(doc); } catch (error) {
    if (error instanceof SemanticValidationError) return error.issues;
    throw error;
  }
  throw new Error("Expected semantic validation failure");
}
describe("schema 1.1 relationships", () => {
  it("resolves the target and defaults, preserving plural", () => {
    const doc = document();
    const model = new ModelParser().parse({ ...doc, entities: [{ ...doc.entities[0]!, plural: "Items" }, doc.entities[1]!] });
    expect(model.entities[0]?.plural).toBe("Items");
    expect(model.entities[0]?.relationships?.[0]).toEqual({ name: "owner", target: model.entities[1], cardinality: "many-to-one", required: false, onDelete: "restrict" });
    expect(model.entities[0]?.relationships?.[0]?.target).toBe(model.entities[1]);
  });
  it("preserves explicit required and restrict", () => {
    const doc = document();
    const model = new ModelParser().parse({ ...doc, entities: [{ ...doc.entities[0]!, relationships: [{ ...relation, required: true, onDelete: "restrict" }] }, doc.entities[1]!] });
    expect(model.entities[0]?.relationships?.[0]?.required).toBe(true);
  });
  it.each([{ cardinality: "one-to-many" }, { cardinality: "many-to-many" }, { cardinality: "one-to-one" }, { cardinality: "other" }, { onDelete: "cascade" }, { onDelete: "set-null" }])("reports unsupported semantics: %j", (change) => {
    const doc = document(); const rel = { ...relation, ...change };
    const changed = { ...doc, entities: [{ ...doc.entities[0]!, relationships: [rel] }, doc.entities[1]!] };
    expect(() => new ModelSchemaRegistry().getValidator("1.1").validate(changed)).not.toThrow();
    expect(issues(changed)[0]?.path).toBe(`entities[0].relationships[0].${"cardinality" in change ? "cardinality" : "onDelete"}`);
  });
  it("rejects missing, ambiguous and self targets and member conflicts", () => {
    for (const target of ["Missing", "Item"]) {
      const doc = document();
      expect(issues({ ...doc, entities: [{ ...doc.entities[0]!, relationships: [{ ...relation, target }] }, doc.entities[1]!] })[0]?.path).toContain(".target");
    }
    const doc = document();
    expect(issues({ ...doc, entities: [...doc.entities, doc.entities[1]!] })[0]?.code).toBe("MODEL013");
    const conflicts = { ...doc, entities: [{ ...doc.entities[0]!, relationships: [{ ...relation, name: "id" }, relation, relation] }, doc.entities[1]!] };
    expect(issues(conflicts).filter((issue) => issue.code === "MODEL010")).toHaveLength(2);
  });
  it("rejects cycles but accepts shared targets in a DAG", () => {
    const doc = document();
    const back = { name: "item", target: "Item", cardinality: "many-to-one" };
    expect(issues({ ...doc, entities: [doc.entities[0]!, { ...doc.entities[1]!, relationships: [back] }] }).some((x) => x.code === "MODEL015")).toBe(true);
    const third = { name: "Third", attributes: [attribute], relationships: [back] };
    expect(issues({ ...doc, entities: [doc.entities[0]!, { ...doc.entities[1]!, relationships: [{ ...back, target: "Third" }] }, third] }).some((x) => x.code === "MODEL015")).toBe(true);
    expect(() => new ModelParser().parse({ ...doc, entities: [...doc.entities, { ...third, relationships: [{ ...back, target: "Owner" }] }] })).not.toThrow();
  });
  it("keeps 1.0 closed to the new properties", () => {
    const doc = document();
    expect(() => new ModelSchemaRegistry().getValidator("1.0").validate({ ...doc, schemaVersion: "1.0" })).toThrow();
  });
  it.each(["relationship", "plural"])("rejects %s in the public planner before producer or renderer", async (kind) => {
    const doc = document();
    const application = new ModelParser().parse(kind === "plural" ? { ...doc, entities: [{ ...doc.entities[0]!, relationships: [], plural: "Items" }, doc.entities[1]!] } : doc);
    const produce = vi.fn(() => []); const render = vi.fn(async () => "");
    const producer = { profileId: "x", moduleId: "x", produce } satisfies GenerationArtifactProducer;
    const planner = new GenerationPlanner({ render } satisfies TemplateEngine, producer, { id: "x", version: "1", templates: [] });
    await expect(planner.plan({ application } as GenerationRequest)).rejects.toBeInstanceOf(UnsupportedModelCapabilityError);
    expect(produce).not.toHaveBeenCalled(); expect(render).not.toHaveBeenCalled();
  });
});
