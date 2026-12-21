import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { TemplatePackLoader, TemplatePackValidationError } from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

const template = { id: "t1", module: "domain", template: "domain/entity.njk", output: "src/{{ name }}.java" };
const valid = { id: "pack", version: "1.0.0", templates: [template] };
const notEmpty = "must be a non-empty string.";

async function load(document: unknown) {
  const reader = new InMemoryFileSystemReader();
  const path = join("virtual", "manifest.yaml");
  reader.set(path, JSON.stringify(document));
  return new TemplatePackLoader(reader).load(path);
}

async function failure(document: unknown): Promise<TemplatePackValidationError> {
  try {
    await load(document);
  } catch (error) {
    expect(error).toBeInstanceOf(TemplatePackValidationError);
    return error as TemplatePackValidationError;
  }
  return expect.fail("Expected template pack validation to fail.");
}

describe("TemplatePackLoader exact validation contract", () => {
  it("returns the pack exactly", async () => {
    expect(await load(valid)).toStrictEqual({ id: "pack", version: "1.0.0", templates: [template] });
  });

  it("reports an empty manifest with every missing field, in order", async () => {
    const error = await failure({});

    expect(error.code).toBe("TEMPLATE002");
    expect(error.issues).toEqual([
      { path: "id", message: notEmpty },
      { path: "version", message: notEmpty },
      { path: "templates", message: "must be an array." },
    ]);
  });

  it("reports a root that is not an object first and still validates the rest", async () => {
    const error = await failure([]);

    expect(error.issues).toEqual([
      { path: "/", message: "must be an object." },
      { path: "id", message: notEmpty },
      { path: "version", message: notEmpty },
      { path: "templates", message: "must be an array." },
    ]);
  });

  it.each([null, "text", 5])("rejects the scalar root %j", async (root) => {
    expect((await failure(root)).issues[0]).toEqual({ path: "/", message: "must be an object." });
  });

  it.each([
    ["id", { ...valid, id: " " }, { path: "id", message: notEmpty }],
    ["version", { ...valid, version: 1 }, { path: "version", message: notEmpty }],
    ["template id", { ...valid, templates: [{ ...template, id: "" }] }, { path: "templates[0].id", message: notEmpty }],
    ["module", { ...valid, templates: [{ ...template, module: undefined }] }, { path: "templates[0].module", message: notEmpty }],
    ["template", { ...valid, templates: [{ ...template, template: 5 }] }, { path: "templates[0].template", message: notEmpty }],
    ["output", { ...valid, templates: [{ ...template, output: null }] }, { path: "templates[0].output", message: notEmpty }],
  ])("reports a single invalid %s", async (_name, document, issue) => {
    const error = await failure(document);

    expect(error.code).toBe("TEMPLATE002");
    expect(error.issues).toEqual([issue]);
  });

  it("reports a non-object template entry with the missing fields", async () => {
    expect((await failure({ ...valid, templates: [template, "x"] })).issues).toEqual([
      { path: "templates[1]", message: "must be an object." },
      { path: "templates[1].id", message: notEmpty },
      { path: "templates[1].module", message: notEmpty },
      { path: "templates[1].template", message: notEmpty },
      { path: "templates[1].output", message: notEmpty },
    ]);
    expect((await failure({ ...valid, templates: [[]] })).issues[0]).toEqual({ path: "templates[0]", message: "must be an object." });
    expect((await failure({ ...valid, templates: [null] })).issues[0]).toEqual({ path: "templates[0]", message: "must be an object." });
  });

  it("reports a duplicate template id on the second occurrence with its own code", async () => {
    const error = await failure({ ...valid, templates: [template, { ...template, template: "domain/other.njk" }] });

    expect(error.code).toBe("TEMPLATE005");
    expect(error.issues).toEqual([{ path: "templates[1].id", message: "template id must be unique." }]);
  });

  it("uses TEMPLATE005 when a duplicate id comes with another kind of issue", async () => {
    const error = await failure({ ...valid, id: "", templates: [template, template] });

    expect(error.code).toBe("TEMPLATE005");
    expect(error.issues.map((issue) => issue.path)).toEqual(["id", "templates[1].id"]);
  });

  it("uses TEMPLATE002 for a manifest without duplicates", async () => {
    expect((await failure({ ...valid, id: "" })).code).toBe("TEMPLATE002");
  });

  it.each([
    "",
    "   ",
    "a\\b.njk",
    "/abs.njk",
    "a/../b.njk",
    "..",
    "C:/x.njk",
    "c:x.njk",
  ])("rejects the unsafe template path %j", async (path) => {
    const error = await failure({ ...valid, templates: [{ ...template, template: path }] });

    expect(error.issues.at(-1)).toEqual(
      path.trim().length === 0
        ? { path: "templates[0].template", message: notEmpty }
        : { path: "templates[0].template", message: "must be a relative, non-absolute path without traversal." },
    );
  });

  it.each(["domain/entity.njk", "a.b/c", "xy:z", "a/b:c", "name..njk".replace("..", ".")])("accepts the template path %s", async (path) => {
    expect((await load({ ...valid, templates: [{ ...template, template: path }] })).templates[0]?.template).toBe(path);
  });

  it("rejects structurally unsafe output patterns", async () => {
    for (const output of ["../x", "/abs", "a/{{ b", "a/}", "a/{x}"]) {
      expect((await failure({ ...valid, templates: [{ ...template, output }] })).issues).toEqual([
        { path: "templates[0].output", message: "must be a structurally safe output pattern." },
      ]);
    }
  });

  it("reports template and output issues of the same entry together", async () => {
    const error = await failure({ ...valid, templates: [{ ...template, template: "/abs", output: "../x" }] });

    expect(error.issues).toEqual([
      { path: "templates[0].template", message: "must be a relative, non-absolute path without traversal." },
      { path: "templates[0].output", message: "must be a structurally safe output pattern." },
    ]);
  });

  it("skips the path checks of an entry that lacks a required field", async () => {
    const error = await failure({ ...valid, templates: [{ id: "t", module: "m", template: "/abs", output: "" }] });

    expect(error.issues).toEqual([{ path: "templates[0].output", message: notEmpty }]);
    expect((await failure({ ...valid, templates: [{ module: "m", template: "/abs", output: "../x" }] })).issues)
      .toEqual([{ path: "templates[0].id", message: notEmpty }]);
    expect((await failure({ ...valid, templates: [{ id: "t", template: "/abs", output: "../x" }] })).issues)
      .toEqual([{ path: "templates[0].module", message: notEmpty }]);
    expect((await failure({ ...valid, templates: [{ id: "t", module: "m", output: "../x" }] })).issues)
      .toEqual([{ path: "templates[0].template", message: notEmpty }]);
  });

  it("keeps the order of the valid templates", async () => {
    const second = { ...template, id: "t2", template: "domain/b.njk" };

    expect((await load({ ...valid, templates: [template, second] })).templates).toStrictEqual([template, second]);
  });
});
