import { fileURLToPath } from "node:url";

import {
  describe,
  expect,
  it,
} from "vitest";

import {
  TemplatePack,
  TemplateDefinitionNotFoundError,
  TemplatePackLoader,
  TemplatePackResolver,
  findTemplateDefinition,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

const manifestPath = fileURLToPath(
  new URL("./fixtures/template-packs/valid-pack/manifest.yaml", import.meta.url),
);
const reader = InMemoryFileSystemReader.fromDirectory(
  fileURLToPath(new URL("./fixtures/template-packs/valid-pack", import.meta.url)),
);

describe("TemplateDefinition lookup", () => {
  it("should find an existing definition", async () => {
    const loader = new TemplatePackLoader(reader);
    const pack = await loader.load(
      manifestPath,
    );

    expect(findTemplateDefinition(pack, "domain-entity")).toBeDefined();
  });

  it("should fail for a missing definition", async () => {
    const loader = new TemplatePackLoader(reader);
    const pack = await loader.load(
      manifestPath,
    );

    expect(() => findTemplateDefinition(pack, "missing-definition"))
      .toThrow("Template definition 'missing-definition' was not found.");
  });

  it("should describe the missing definition error contract", () => {
    const error = new TemplateDefinitionNotFoundError("missing-definition");

    expect(error.code).toBe("TEMPLATE006");
    expect(error.name).toBe("TemplateDefinitionNotFoundError");
    expect(error.message).toBe(
      "Template definition 'missing-definition' was not found.",
    );
  });
});
