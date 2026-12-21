import { describe, expect, it, vi } from "vitest";
import { assertSupportedModelCapabilities, GenerationPlanner, MANY_TO_ONE_RELATIONSHIPS_CAPABILITY, ModelParser, ModelSchemaRegistry, SemanticValidationError, UnsupportedModelCapabilityError, type ApplicationModelDocument, type GenerationArtifactProducer, type GenerationRequest, type TemplateEngine } from "../src/index.js";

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
  const profileWith = (capabilities?: readonly { id: string; modules: readonly string[] }[]) => ({
    id: "p", version: "1", technology: { language: "x", languageVersion: "1" }, architecture: { style: "x" },
    modules: [{ id: "a", requires: [] }, { id: "b", requires: ["a"] }], options: [], templatePack: { id: "p", version: "1" },
    ...(capabilities === undefined ? {} : { capabilities }),
  });
  const modulesOf = (...ids: string[]) => ids.map((id) => ({ id, requires: [] }));
  const messageOf = (profile: ReturnType<typeof profileWith>, ...modules: string[]) => {
    try { assertSupportedModelCapabilities(new ModelParser().parse(document()), { profile, modules: modulesOf(...modules) }); } catch (error) {
      expect(error).toBeInstanceOf(UnsupportedModelCapabilityError); expect((error as UnsupportedModelCapabilityError).code).toBe("GEN001");
      return (error as Error).message;
    }
    return undefined;
  };
  it("rejects relationships in the public planner before producer or renderer", async () => {
    const application = new ModelParser().parse(document());
    const produce = vi.fn(() => []); const render = vi.fn(async () => "");
    const producer = { profileId: "x", moduleId: "x", produce } satisfies GenerationArtifactProducer;
    const planner = new GenerationPlanner({ render } satisfies TemplateEngine, producer, { id: "x", version: "1", templates: [] });
    await expect(planner.plan({ application, profile: profileWith(), modules: modulesOf("a"), options: new Map() })).rejects.toBeInstanceOf(UnsupportedModelCapabilityError);
    expect(produce).not.toHaveBeenCalled(); expect(render).not.toHaveBeenCalled();
  });
  it("rejects relationships when the profile declares no capability", () => {
    expect(messageOf(profileWith(), "a", "b")).toContain("profile 'p' does not support");
    expect(messageOf(profileWith([{ id: "other", modules: ["a"] }]), "a", "b")).toContain("does not support");
  });
  it("rejects relationships on a partial module selection and names the missing modules", () => {
    const profile = profileWith([{ id: MANY_TO_ONE_RELATIONSHIPS_CAPABILITY, modules: ["a", "b"] }]);
    expect(messageOf(profile, "a")).toContain("without modules: b");
    expect(messageOf(profile, "b")).toContain("without modules: a");
  });
  it("names every missing module in the diagnostic and keeps a stable capability id and error name", () => {
    const profile = profileWith([{ id: MANY_TO_ONE_RELATIONSHIPS_CAPABILITY, modules: ["a", "b"] }]);
    expect(MANY_TO_ONE_RELATIONSHIPS_CAPABILITY).toBe("relationships.many-to-one");
    expect(messageOf(profile)).toBe("Entity 'Item' declares relationships, which profile 'p' does not support without modules: a, b.");
    expect(new UnsupportedModelCapabilityError("x").name).toBe("UnsupportedModelCapabilityError");
  });
  it("accepts relationships when the capability and all of its modules are selected, and models without relationships always", () => {
    const profile = profileWith([{ id: MANY_TO_ONE_RELATIONSHIPS_CAPABILITY, modules: ["a", "b"] }]);
    expect(messageOf(profile, "b", "a")).toBeUndefined();
    const plain = new ModelParser().parse({ ...document(), entities: [{ name: "Owner", attributes: [attribute] }] });
    expect(() => assertSupportedModelCapabilities(plain, { profile: profileWith(), modules: [] })).not.toThrow();
  });
});
