import { describe, expect, it } from "vitest";

import {
  GenerationPlanner,
  GenerationProducerCompatibilityError,
  ModelParser,
  ModuleResolutionError,
  ModuleResolver,
  OptionResolutionError,
  OptionResolver,
  OutputPathResolutionError,
  SemanticValidationError,
  SimpleOutputPathResolver,
  TemplatePackResolutionError,
  TemplatePackResolver,
  type ApplicationModelDocument,
  type GenerationArtifactProducer,
  type GenerationRequest,
  type Module,
  type ProfileOption,
  type TemplateEngine,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

function failureOf<E extends Error>(action: () => unknown, type: new (...args: never[]) => E): E {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(type);
    return error as E;
  }
  return expect.fail("Expected a failure.");
}

const module = (id: string, ...requires: string[]): Module => ({ id, requires });

describe("ModuleResolver messages", () => {
  const resolver = new ModuleResolver();

  it("reports a duplicate module", () => {
    const error = failureOf(() => resolver.resolveAll([module("a"), module("a")]), ModuleResolutionError);

    expect(error.message).toBe("Module resolution failed.");
    expect(error.name).toBe("ModuleResolutionError");
    expect(error.issues).toEqual([{ code: "MODULE001", message: "Duplicate module 'a'.", moduleId: "a" }]);
  });

  it("reports an unknown requirement for the requiring module", () => {
    const error = failureOf(() => resolver.resolveAll([module("a", "ghost", "phantom")]), ModuleResolutionError);

    expect(error.issues).toEqual([
      { code: "MODULE002", message: "Module 'a' requires unknown module 'ghost'.", moduleId: "a" },
      { code: "MODULE002", message: "Module 'a' requires unknown module 'phantom'.", moduleId: "a" },
    ]);
  });

  it("reports a requested module that does not exist", () => {
    const error = failureOf(() => resolver.resolveSelected([module("a")], ["a", "zzz"]), ModuleResolutionError);

    expect(error.issues).toEqual([{ code: "MODULE004", message: "Requested module 'zzz' does not exist.", moduleId: "zzz" }]);
  });

  it("collects the duplicate, unknown requirement and unknown request issues together in order", () => {
    const error = failureOf(
      () => resolver.resolveSelected([module("a", "x"), module("a")], ["y"]),
      ModuleResolutionError,
    );

    expect(error.issues.map((issue) => issue.code)).toEqual(["MODULE001", "MODULE002", "MODULE004"]);
  });

  it("reports a cycle starting at the repeated module, not at the first visited one", () => {
    const error = failureOf(
      () => resolver.resolveAll([module("a", "b"), module("b", "c"), module("c", "b")]),
      ModuleResolutionError,
    );

    expect(error.issues).toEqual([
      { code: "MODULE003", message: "Circular module dependency: b -> c -> b.", moduleId: "b" },
    ]);
  });

  it("reports a self dependency", () => {
    const error = failureOf(() => resolver.resolveAll([module("a", "a")]), ModuleResolutionError);

    expect(error.issues).toEqual([{ code: "MODULE003", message: "Circular module dependency: a -> a.", moduleId: "a" }]);
  });

  it("orders dependencies before their dependents and visits each module once", () => {
    const modules = [module("app", "core", "db"), module("db", "core"), module("core")];

    expect(resolver.resolveAll(modules).map((entry) => entry.id)).toEqual(["core", "db", "app"]);
    expect(resolver.resolveSelected(modules, ["db"]).map((entry) => entry.id)).toEqual(["core", "db"]);
  });
});

describe("OptionResolver messages", () => {
  const resolver = new OptionResolver();
  const option = (id: string, values: string[], defaultValue: string): ProfileOption => ({ id, values, defaultValue });

  it("reports a duplicate option", () => {
    const error = failureOf(
      () => resolver.resolve([option("o", ["a"], "a"), option("o", ["a"], "a")], new Map()),
      OptionResolutionError,
    );

    expect(error.message).toBe("Option resolution failed.");
    expect(error.name).toBe("OptionResolutionError");
    expect(error.issues).toEqual([{ code: "OPTION001", message: "Duplicate option 'o'.", optionId: "o" }]);
  });

  it("reports a default that is not one of the values", () => {
    const error = failureOf(() => resolver.resolve([option("o", ["a", "b"], "c")], new Map()), OptionResolutionError);

    expect(error.issues).toEqual([
      { code: "OPTION002", message: "Option 'o' defaults to 'c', which is not one of: a, b.", optionId: "o" },
    ]);
  });

  it("reports an assignment to an undeclared option", () => {
    const error = failureOf(() => resolver.resolve([], new Map([["ghost", "x"]])), OptionResolutionError);

    expect(error.issues).toEqual([
      { code: "OPTION003", message: "Requested option 'ghost' is not declared by this profile.", optionId: "ghost" },
    ]);
  });

  it("reports a value the option does not accept", () => {
    const error = failureOf(
      () => resolver.resolve([option("o", ["a", "b"], "a")], new Map([["o", "z"]])),
      OptionResolutionError,
    );

    expect(error.issues).toEqual([
      { code: "OPTION004", message: "Option 'o' does not accept 'z'. Allowed values: a, b.", optionId: "o" },
    ]);
  });

  it("does not treat an option with an invalid default as declared", () => {
    const error = failureOf(
      () => resolver.resolve([option("o", ["a"], "b")], new Map([["o", "a"]])),
      OptionResolutionError,
    );

    expect(error.issues.map((issue) => issue.code)).toEqual(["OPTION002", "OPTION003"]);
  });

  it("keeps the first declaration of a duplicate and resolves defaults and assignments", () => {
    const resolved = resolver.resolve(
      [option("o", ["a", "b"], "a"), option("p", ["x", "y"], "y")],
      new Map([["o", "b"]]),
    );

    expect([...resolved]).toEqual([["o", "b"], ["p", "y"]]);
  });
});

describe("OutputPathResolver errors", () => {
  const resolver = new SimpleOutputPathResolver();

  it("names the missing variable and carries its code", () => {
    const error = failureOf(() => resolver.resolve("src/{{ name }}.java", {}), OutputPathResolutionError);

    expect(error.message).toBe("Missing output variable 'name'.");
    expect(error.code).toBe("TEMPLATE008");
    expect(error.name).toBe("OutputPathResolutionError");
  });

  it("rejects unsupported placeholder syntax", () => {
    expect(failureOf(() => resolver.resolve("src/{x}", {}), OutputPathResolutionError).message)
      .toBe("Output pattern contains unsupported placeholder syntax.");
    expect(failureOf(() => resolver.resolve("src/}", {}), OutputPathResolutionError).message)
      .toBe("Output pattern contains unsupported placeholder syntax.");
  });

  it("rejects a resolved path that is unsafe, naming the subject", () => {
    expect(failureOf(() => resolver.resolve("src/{{ name }}", { name: ".." }), OutputPathResolutionError).message)
      .toBe("Output path must not contain traversal segments.");
  });

  it("does not resolve inherited object properties as variables", () => {
    expect(failureOf(() => resolver.resolve("src/{{ toString }}", {}), OutputPathResolutionError).message)
      .toBe("Missing output variable 'toString'.");
  });
});

describe("TemplatePackResolver errors", () => {
  const root = "packs";
  const manifest = (id: string, version: string) => `id: ${id}\nversion: "${version}"\ntemplates: []\n`;
  const resolverFor = (files: Record<string, string>) => new TemplatePackResolver(root, new InMemoryFileSystemReader(files));
  const rejection = async (promise: Promise<unknown>) => {
    try {
      await promise;
    } catch (error) {
      expect(error).toBeInstanceOf(TemplatePackResolutionError);
      return error as TemplatePackResolutionError;
    }
    return expect.fail("Expected a resolution failure.");
  };

  it("reports an unsafe id with its displayed value", async () => {
    const error = await rejection(resolverFor({}).resolve({ id: "../x", version: "1" }));

    expect(error.code).toBe("TEMPLATE001");
    expect(error.message).toBe("Template pack '../x' was not found.");
  });

  it("reports a missing pack by id", async () => {
    const error = await rejection(resolverFor({}).resolve({ id: "ghost", version: "1" }));

    expect(error.code).toBe("TEMPLATE001");
    expect(error.message).toBe("Template pack 'ghost' was not found.");
  });

  it("reports an id mismatch", async () => {
    const error = await rejection(resolverFor({ "packs/a/manifest.yaml": manifest("b", "1") }).resolve({ id: "a", version: "1" }));

    expect(error.code).toBe("TEMPLATE003");
    expect(error.message).toBe("Template pack id 'b' does not match requested id 'a'.");
  });

  it("reports a version mismatch", async () => {
    const error = await rejection(resolverFor({ "packs/a/manifest.yaml": manifest("a", "2") }).resolve({ id: "a", version: "1" }));

    expect(error.code).toBe("TEMPLATE004");
    expect(error.message).toBe("Template pack version '2' does not match requested version '1'.");
  });
});

describe("GenerationPlanner compatibility error", () => {
  it("carries the producer and the requested module ids", async () => {
    const producer: GenerationArtifactProducer = { profileId: "p", moduleId: "m", produce: () => [] };
    const engine: TemplateEngine = { render: async () => "" };
    const request = {
      application: { schemaVersion: "1.0", name: "app", entities: [] },
      profile: { id: "other", version: "1", technology: { language: "java", languageVersion: "25" }, architecture: { style: "x" }, modules: [], options: [], templatePack: { id: "t", version: "1" } },
      modules: [module("a"), module("b")],
      options: new Map(),
    } as unknown as GenerationRequest;

    try {
      await new GenerationPlanner(engine, producer, { id: "t", version: "1", templates: [] }).plan(request);
      expect.fail("Expected a compatibility failure.");
    } catch (error) {
      expect(error).toBeInstanceOf(GenerationProducerCompatibilityError);
      const failure = error as GenerationProducerCompatibilityError;
      expect(failure.message).toBe("Generation producer 'p/m' is incompatible with the generation request.");
      expect(failure.producerProfileId).toBe("p");
      expect(failure.producerModuleId).toBe("m");
      expect(failure.requestProfileId).toBe("other");
      expect(failure.requestModuleIds).toEqual(["a", "b"]);
    }
  });
});

describe("relationship validation messages", () => {
  const id = { name: "id", type: "uuid" as const };
  const document = (entities: ApplicationModelDocument["entities"]): ApplicationModelDocument =>
    ({ schemaVersion: "1.1", application: { name: "app" }, entities });
  const relation = (overrides: Record<string, unknown> = {}) => ({ name: "owner", target: "Owner", cardinality: "many-to-one", ...overrides });
  const issuesOf = (entities: ApplicationModelDocument["entities"]) => {
    try {
      new ModelParser().parse(document(entities));
    } catch (error) {
      expect(error).toBeInstanceOf(SemanticValidationError);
      return (error as SemanticValidationError).issues;
    }
    return expect.fail("Expected a semantic failure.");
  };
  const owner = { name: "Owner", attributes: [id] };

  it("reports a relationship name that conflicts with an attribute", () => {
    expect(issuesOf([{ name: "Item", attributes: [id, { name: "owner", type: "string" as const }], relationships: [relation()] }, owner])).toEqual([
      { code: "MODEL010", message: "Relationship name 'owner' conflicts with another member.", path: "entities[0].relationships[0].name" },
    ]);
  });

  it("reports an unsupported cardinality and onDelete", () => {
    expect(issuesOf([{ name: "Item", attributes: [id], relationships: [relation({ cardinality: "one-to-many", onDelete: "cascade" })] }, owner])).toEqual([
      { code: "MODEL011", message: "Unsupported cardinality 'one-to-many'.", path: "entities[0].relationships[0].cardinality" },
      { code: "MODEL012", message: "Unsupported onDelete 'cascade'.", path: "entities[0].relationships[0].onDelete" },
    ]);
  });

  it("reports an unknown target and a self reference", () => {
    expect(issuesOf([{ name: "Item", attributes: [id], relationships: [relation({ target: "Nowhere" })] }, owner])).toEqual([
      { code: "MODEL013", message: "Relationship target 'Nowhere' is unknown or ambiguous.", path: "entities[0].relationships[0].target" },
    ]);
    expect(issuesOf([{ name: "Item", attributes: [id], relationships: [relation({ target: "Item" })] }])).toEqual([
      { code: "MODEL014", message: "Self-referencing relationships are not supported.", path: "entities[0].relationships[0].target" },
    ]);
  });

  it("reports the edge that closes a cycle", () => {
    const issues = issuesOf([
      { name: "Item", attributes: [id], relationships: [relation()] },
      { name: "Owner", attributes: [id], relationships: [relation({ name: "item", target: "Item" })] },
    ]);

    expect(issues).toEqual([
      { code: "MODEL015", message: "Relationship cycle is not supported.", path: "entities[1].relationships[0].target" },
    ]);
  });

  it("accepts a valid relationship and a chain without a cycle", () => {
    expect(() => new ModelParser().parse(document([
      { name: "Item", attributes: [id], relationships: [relation()] },
      { name: "Owner", attributes: [id], relationships: [relation({ name: "org", target: "Org" })] },
      { name: "Org", attributes: [id] },
    ]))).not.toThrow();
  });
});
