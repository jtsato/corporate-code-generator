import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  FilePlan,
  ModelParser,
  ModelSchemaRegistry,
  ModuleResolutionError,
  ModuleResolver,
  ProfileLoader,
  ProfileValidationError,
  SchemaValidationError,
  SchemaValidator,
  SemanticValidationError,
  TemplatePackLoader,
  TemplatePackValidationError,
  UnsupportedSchemaVersionError,
  type ApplicationModelDocument,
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

async function rejectionOf<E extends Error>(promise: Promise<unknown>, type: new (...args: never[]) => E): Promise<E> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(type);
    return error as E;
  }
  return expect.fail("Expected a rejection.");
}

function readerOf(document: unknown): { reader: InMemoryFileSystemReader; path: string } {
  const reader = new InMemoryFileSystemReader();
  const path = join("virtual", "document.yaml");
  reader.set(path, JSON.stringify(document));
  return { reader, path };
}

describe("FilePlan target identity", () => {
  it("keeps paths apart when only their upper-case forms collide", () => {
    // U+00DF upper-cases to "SS" but lower-cases to itself: these are two distinct files.
    const plan = FilePlan.create(
      ["docs/ss.md", "docs/\u00df.md"].map((targetPath) => ({ kind: "CREATE" as const, targetPath, content: "" })),
    );

    expect(plan.operations).toHaveLength(2);
  });
});

describe("ModelParser optional members", () => {
  it("omits the namespace and plural keys when the document does not declare them", () => {
    const model = new ModelParser().parse({
      schemaVersion: "1.0",
      application: { name: "service" },
      entities: [{ name: "Wallet", attributes: [] }],
    });

    expect(model).toStrictEqual({
      schemaVersion: "1.0",
      name: "service",
      entities: [{ name: "Wallet", attributes: [], uniqueGroups: [], audited: false }],
    });
  });

  it("reports a cycle once even when its members are reached again", () => {
    const entity = (name: string, ...targets: string[]) => ({
      name,
      attributes: [],
      relationships: targets.map((target) => ({
        name: target.toLowerCase(),
        target,
        cardinality: "many-to-one" as const,
      })),
    });
    const document: ApplicationModelDocument = {
      schemaVersion: "1.1",
      application: { name: "service" },
      entities: [entity("A", "B", "C"), entity("B", "C"), entity("C", "B")],
    };

    const error = failureOf(() => new ModelParser().parse(document), SemanticValidationError);

    expect(error.issues).toEqual([
      { code: "MODEL015", message: "Relationship cycle is not supported.", path: "entities[2].relationships[0].target" },
    ]);
  });
});

describe("ModuleResolver cycle path", () => {
  it("leaves an already resolved sibling out of the reported cycle", () => {
    const modules = [
      { id: "a", requires: ["b", "c"] },
      { id: "b", requires: [] },
      { id: "c", requires: ["a"] },
    ];

    const error = failureOf(() => new ModuleResolver().resolveAll(modules), ModuleResolutionError);

    expect(error.issues).toEqual([
      { code: "MODULE003", message: "Circular module dependency: a -> c -> a.", moduleId: "a" },
    ]);
  });
});

describe("ProfileLoader capability references", () => {
  it("does not treat a module with malformed requirements as declared", async () => {
    const { reader, path } = readerOf({
      id: "profile",
      version: "1.0.0",
      technology: { language: "java", languageVersion: "25" },
      architecture: { style: "clean" },
      templatePack: { id: "pack", version: "1.0.0" },
      modules: [{ id: "domain", requires: "none" }],
      capabilities: [{ id: "crud", modules: ["domain"] }],
    });

    const error = await rejectionOf(new ProfileLoader(reader).load(path), ProfileValidationError);

    expect(error.issues).toEqual([
      { path: "modules[0].requires", message: "must be an array." },
      { path: "capabilities[0].modules[0]", message: "references unknown module 'domain'." },
    ]);
  });
});

describe("TemplatePackLoader missing identifiers", () => {
  it("does not report templates without an id as duplicates of each other", async () => {
    const definition = { module: "domain", template: "domain/entity.njk", output: "src/Entity.java" };
    const { reader, path } = readerOf({ id: "pack", version: "1.0.0", templates: [definition, definition] });

    const error = await rejectionOf(new TemplatePackLoader(reader).load(path), TemplatePackValidationError);

    expect(error.code).toBe("TEMPLATE002");
    expect(error.issues).toEqual([
      { path: "templates[0].id", message: "must be a non-empty string." },
      { path: "templates[1].id", message: "must be a non-empty string." },
    ]);
  });
});

describe("Schema access", () => {
  it("rejects a version that only names an inherited object member", () => {
    const error = failureOf(() => new ModelSchemaRegistry().get("constructor"), UnsupportedSchemaVersionError);

    expect(error.code).toBe("MODEL004");
    expect(error.message).toBe("Unsupported application model schema version 'constructor'.");
  });

  it("reports no validation errors when the compiled validator provides none", () => {
    const validator = new SchemaValidator(() => false);

    const error = failureOf(() => validator.validate({}), SchemaValidationError);

    expect(error.validationErrors).toEqual([]);
  });
});
