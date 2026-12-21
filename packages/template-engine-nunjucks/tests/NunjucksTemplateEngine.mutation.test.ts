import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import nunjucks from "nunjucks";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { NUNJUCKS_ENVIRONMENT_OPTIONS } from "../src/NunjucksEnvironmentOptions.js";
import { precompiledTemplateKey, type PrecompiledTemplateFactory } from "../src/PrecompiledFileSystemLoader.js";
import { NunjucksTemplateEngine } from "../src/index.js";

const precompiledModules = { entries: {} as Record<string, unknown> };
const PACK = 'mutation-pack';
const moduleFile = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'precompiled', PACK + '.js');
// Shared by reference with the module the engine imports, which is cached after the first load.
(globalThis as Record<string, unknown>).__ccgPrecompiledEntries = precompiledModules.entries;

function precompile(path: string, source: string): PrecompiledTemplateFactory {
  const environment = new nunjucks.Environment(null, { ...NUNJUCKS_ENVIRONMENT_OPTIONS });
  const code = nunjucks.compiler.compile(source, environment.asyncFilters, environment.extensionsList, path, environment.opts);
  return new Function(code) as PrecompiledTemplateFactory;
}

function clearEntries(): void {
  for (const key of Object.keys(precompiledModules.entries)) delete precompiledModules.entries[key];
}

let createdDirectory: string | undefined;

describe("NunjucksTemplateEngine precompiled loading and results", () => {
  beforeAll(async () => {
    createdDirectory = await mkdir(dirname(moduleFile), { recursive: true });
    await writeFile(moduleFile, "export default globalThis.__ccgPrecompiledEntries;\n");
  });

  afterAll(async () => {
    await rm(moduleFile, { force: true });
    if (createdDirectory !== undefined) await rm(createdDirectory, { recursive: true, force: true });
  });

  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "ccg-nunjucks-mutation-"));
    clearEntries();
  });

  afterEach(async () => {
    clearEntries();
    await rm(root, { recursive: true, force: true });
  });

  it("renders from the precompiled module of the pack directory when one exists", async () => {
    const directory = join(root, PACK);
    await mkdir(directory, { recursive: true });
    const path = resolve(directory, "t.njk");
    await writeFile(path, "from source");
    // Same key as the source file, but the compiled code renders different text,
    // so the output shows which one the engine used.
    precompiledModules.entries[precompiledTemplateKey(path, "from source")] = precompile(path, "from precompiled");

    expect(await new NunjucksTemplateEngine([directory]).render("t.njk", {})).toBe("from precompiled");
  });

  it("keeps the first factory registered for a key", async () => {
    const directory = join(root, PACK);
    await mkdir(directory, { recursive: true });
    const path = resolve(directory, "t.njk");
    await writeFile(path, "from source");
    const key = precompiledTemplateKey(path, "from source");
    precompiledModules.entries[key] = precompile(path, "first");

    const engine = new NunjucksTemplateEngine([directory, directory]);
    (engine as unknown as { precompiled: Map<string, unknown> }).precompiled.set(key, precompile(path, "already loaded"));

    expect(await engine.render("t.njk", {})).toBe("already loaded");
  });

  it("rejects with a descriptive error when rendering yields no result", async () => {
    const directory = join(root, "plain");
    await mkdir(directory, { recursive: true });
    const engine = new NunjucksTemplateEngine([directory]);
    (engine as unknown as { environment: { render: (...args: unknown[]) => void } }).environment.render =
      (_template: unknown, _model: unknown, callback: (error: Error | null, result: string | null) => void) => callback(null, null);

    await expect(engine.render("t.njk", {})).rejects.toThrow("Template 't.njk' produced no result.");
  });
});
