import { join } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import {
  TemplatePackLoader,
  TemplatePackValidationError,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

const validTemplate = [
  "  - id: t1",
  "    module: domain",
  "    template: domain/entity.njk",
  "    output: src/{{ name }}.java",
].join("\n");

describe("TemplatePackLoader structural validation branches", () => {
  const directory = join("virtual", "ccg-template-pack-loader-");
  let reader: InMemoryFileSystemReader;

  beforeEach(() => {
    reader = new InMemoryFileSystemReader();
  });

  async function issuesFor(manifest: string) {
    const path = join(directory, "manifest.yaml");
    reader.set(path, manifest);

    try {
      await new TemplatePackLoader(reader).load(path);
    } catch (error) {
      expect(error).toBeInstanceOf(TemplatePackValidationError);
      return error as TemplatePackValidationError;
    }

    return expect.fail("Expected template pack validation to fail.");
  }

  it("rejects a manifest whose root is not an object", async () => {
    const error = await issuesFor("- just\n- a list\n");

    expect(error.code).toBe("TEMPLATE002");
    expect(error.issues).toContainEqual({ path: "/", message: "must be an object." });
    expect(error.issues).toContainEqual({ path: "id", message: "must be a non-empty string." });
  });

  it("rejects templates that are not an array", async () => {
    const error = await issuesFor("id: a\nversion: 1.0.0\ntemplates: nope\n");

    expect(error.issues).toEqual([{ path: "templates", message: "must be an array." }]);
  });

  it("rejects a template entry that is not an object", async () => {
    const error = await issuesFor("id: a\nversion: 1.0.0\ntemplates:\n  - plain\n");

    expect(error.issues[0]).toEqual({ path: "templates[0]", message: "must be an object." });
  });

  it.each([
    ["an absolute template path", "/abs/entity.njk"],
    ["a backslash template path", "domain\\\\entity.njk"],
    ["a drive-letter template path", "C:entity.njk"],
    ["a traversal template path", "../entity.njk"],
  ])("rejects %s", async (_label, template) => {
    const error = await issuesFor(
      `id: a\nversion: 1.0.0\ntemplates:\n  - id: t1\n    module: m\n    template: "${template}"\n    output: out.txt\n`,
    );

    expect(error.issues).toEqual([
      {
        path: "templates[0].template",
        message: "must be a relative, non-absolute path without traversal.",
      },
    ]);
  });

  it("rejects an unsafe output pattern", async () => {
    const error = await issuesFor(
      `id: a\nversion: 1.0.0\ntemplates:\n  - id: t1\n    module: m\n    template: t.njk\n    output: "../out.txt"\n`,
    );

    expect(error.issues).toEqual([
      { path: "templates[0].output", message: "must be a structurally safe output pattern." },
    ]);
  });
});
