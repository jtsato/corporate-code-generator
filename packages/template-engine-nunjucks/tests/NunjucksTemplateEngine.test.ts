import {
  mkdtemp,
  rm,
  writeFile,
} from "node:fs/promises";

import {
  tmpdir,
} from "node:os";

import {
  dirname,
  join,
  resolve,
} from "node:path";

import {
  fileURLToPath,
} from "node:url";

import {
  describe,
  expect,
  it,
} from "vitest";

import {
  NunjucksTemplateEngine,
} from "../src/index.js";

const currentDirectory = dirname(
  fileURLToPath(import.meta.url),
);

const templateDirectory = resolve(
  currentDirectory,
  "templates",
);

describe("NunjucksTemplateEngine", () => {
  it("should render a template", async () => {
    const engine =
      new NunjucksTemplateEngine([
        templateDirectory,
      ]);

    const result = await engine.render(
      "hello.njk",
      {
        name: "Corporate Code Generator",
      },
    );

    expect(result.trim()).toBe(
      "Hello Corporate Code Generator!",
    );
  });

  it("should fail when a template variable is undefined", async () => {
    const engine =
      new NunjucksTemplateEngine([
        templateDirectory,
      ]);

    await expect(
      engine.render(
        "hello.njk",
        {},
      ),
    ).rejects.toThrow();
  });

  it("should compile each template once per engine and render with fresh models", async () => {
    const directory = await mkdtemp(join(tmpdir(), "nunjucks-cache-"));

    try {
      await writeFile(join(directory, "cached.njk"), "v1 {{ name }}");

      const engine = new NunjucksTemplateEngine([directory]);

      expect(await engine.render("cached.njk", { name: "a" })).toBe("v1 a");

      await writeFile(join(directory, "cached.njk"), "v2 {{ name }}");

      expect(await engine.render("cached.njk", { name: "b" })).toBe("v1 b");
      expect(
        await new NunjucksTemplateEngine([directory]).render("cached.njk", { name: "c" }),
      ).toBe("v2 c");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
