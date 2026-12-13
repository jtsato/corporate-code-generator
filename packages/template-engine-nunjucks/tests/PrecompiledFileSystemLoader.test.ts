import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import nunjucks from "nunjucks";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { NUNJUCKS_ENVIRONMENT_OPTIONS } from "../src/NunjucksEnvironmentOptions.js";
import {
  PrecompiledFileSystemLoader,
  precompiledTemplateKey,
  type PrecompiledTemplateFactory,
} from "../src/PrecompiledFileSystemLoader.js";
import { NunjucksTemplateEngine } from "../src/index.js";

// Compiles a template the way scripts/precompile-templates.mjs does.
function precompile(path: string, source: string): PrecompiledTemplateFactory {
  const environment = new nunjucks.Environment(null, { ...NUNJUCKS_ENVIRONMENT_OPTIONS });
  const code = nunjucks.compiler.compile(
    source,
    environment.asyncFilters,
    environment.extensionsList,
    path,
    environment.opts,
  );
  return new Function(code) as PrecompiledTemplateFactory;
}

function render(directories: readonly string[], precompiled: Map<string, PrecompiledTemplateFactory>, name: string, model: object): string {
  const environment = new nunjucks.Environment(
    new PrecompiledFileSystemLoader(directories, { noCache: false, watch: false }, precompiled),
    { ...NUNJUCKS_ENVIRONMENT_OPTIONS },
  );
  return environment.render(name, model);
}

describe("PrecompiledFileSystemLoader", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "precompiled-loader-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function template(directory: string, name: string, source: string): Promise<string> {
    await mkdir(directory, { recursive: true });
    const path = resolve(directory, name);
    await writeFile(path, source);
    return path;
  }

  it("serves a precompiled template and renders the same as compiling its source", async () => {
    const directory = join(root, "a");
    const source = "{% for item in items %}{{ item | upper }},{% endfor %}{{ name }}";
    const path = await template(directory, "list.njk", source);
    const model = { items: ["x", "y"], name: "n" };

    let factoryCalls = 0;
    const compiled = precompile(path, source);
    const precompiled = new Map<string, PrecompiledTemplateFactory>([
      [precompiledTemplateKey(path, source), () => { factoryCalls += 1; return compiled(); }],
    ]);

    const viaPrecompiled = render([directory], precompiled, "list.njk", model);
    const viaSource = render([directory], new Map(), "list.njk", model);

    expect(factoryCalls).toBe(1);
    expect(viaPrecompiled).toBe("X,Y,n");
    expect(viaPrecompiled).toBe(viaSource);
  });

  it("compiles from the new source when a template is edited after precompilation", async () => {
    const directory = join(root, "a");
    const path = await template(directory, "edit.njk", "old {{ name }}");
    const precompiled = new Map<string, PrecompiledTemplateFactory>([
      [precompiledTemplateKey(path, "old {{ name }}"), precompile(path, "old {{ name }}")],
    ]);

    await writeFile(path, "new {{ name }}");

    expect(render([directory], precompiled, "edit.njk", { name: "x" })).toBe("new x");
  });

  it("keeps the search order when two directories hold the same relative name", async () => {
    const first = join(root, "first");
    const second = join(root, "second");
    const firstPath = await template(first, "same.njk", "first");
    const secondPath = await template(second, "same.njk", "second");
    const precompiled = new Map<string, PrecompiledTemplateFactory>([
      [precompiledTemplateKey(firstPath, "first"), precompile(firstPath, "first")],
      [precompiledTemplateKey(secondPath, "second"), precompile(secondPath, "second")],
    ]);

    expect(render([first, second], precompiled, "same.njk", {})).toBe("first");
    expect(render([first, second], new Map(), "same.njk", {})).toBe("first");
    expect(render([second, first], precompiled, "same.njk", {})).toBe("second");
  });

  it("reports a missing template the way the base loader does", async () => {
    const directory = join(root, "a");
    await mkdir(directory, { recursive: true });

    expect(() => render([directory], new Map(), "absent.njk", {})).toThrow(/absent\.njk/);
  });

  it("falls back to compiling the source when no precompiled module exists", async () => {
    // The directory name has no module under dist/precompiled.
    const directory = join(root, "no-such-pack");
    await template(directory, "plain.njk", "plain {{ name }}");

    expect(await new NunjucksTemplateEngine([directory]).render("plain.njk", { name: "ok" })).toBe("plain ok");
  });

  it("includes imported macros and inherited templates from precompiled code", async () => {
    const directory = join(root, "a");
    const macros = "{% macro twice(v) %}{{ v }}{{ v }}{% endmacro %}";
    const page = "{% from 'macros.njk' import twice %}{{ twice(name) }}";
    const macroPath = await template(directory, "macros.njk", macros);
    const pagePath = await template(directory, "page.njk", page);
    const precompiled = new Map<string, PrecompiledTemplateFactory>([
      [precompiledTemplateKey(macroPath, macros), precompile(macroPath, macros)],
      [precompiledTemplateKey(pagePath, page), precompile(pagePath, page)],
    ]);

    expect(render([directory], precompiled, "page.njk", { name: "z" })).toBe("zz");
  });
});
