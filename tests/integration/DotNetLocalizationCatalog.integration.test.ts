import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { FilePlan } from "@corporate-code-generator/core";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CATALOG_PATH = "src/main/EntryPoint.WebApi/Commons/Localization/MessageCatalog.cs";
const MODELS = [
  "examples/wallet-service/model.yaml",
  "examples/audited-wallet-service/model.yaml",
  "examples/composite-unique-service/model.yaml",
  "examples/nestjs-identifier-only/model.yaml",
] as const;

async function generate(modelPath: string): Promise<ReadonlyMap<string, string>> {
  let captured: FilePlan | undefined;
  const exitCode = await new GenerateCommand(async (plan) => { captured = plan; }).execute({
    modelPath: resolve(repoRoot, modelPath),
    profileId: "dotnet-clean-architecture",
    moduleIds: [],
    optionAssignments: new Map(),
    outputDirectory: "generated-in-memory",
    dryRun: false,
  });
  expect(exitCode, modelPath).toBe(0);

  return new Map((captured as unknown as FilePlan).operations.map((operation) => [operation.targetPath, operation.content]));
}

/** The keys each locale of the generated catalog declares, read from the generated source and not from the rules. */
function catalogKeys(source: string): ReadonlyMap<string, readonly string[]> {
  const catalogs = new Map<string, string[]>();
  let current: string[] = [];

  for (const line of source.split("\n")) {
    const locale = /^ {8}\["([^"]+)"\] = new Dictionary/.exec(line);
    if (locale !== null) {
      current = [];
      catalogs.set(locale[1] as string, current);
      continue;
    }

    const entry = /^ {12}\["([^"]+)"\] = ".+",$/.exec(line);
    if (entry !== null) {
      current.push(entry[1] as string);
    }
  }

  return catalogs;
}

/** Every message key the generated production code can put in an exception or a violation: a dotted lower-case literal. */
function emittedKeys(files: ReadonlyMap<string, string>): readonly string[] {
  const keys = new Set<string>();

  for (const [path, content] of files) {
    if (!path.startsWith("src/main/") || !path.endsWith(".cs") || path === CATALOG_PATH) {
      continue;
    }

    for (const literal of content.matchAll(/"([a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+)"/g)) {
      keys.add(literal[1] as string);
    }
  }

  return [...keys].sort();
}

describe("generated .NET message catalog", () => {
  it.each(MODELS)("translates every key the generated code emits, in every locale, and holds no orphan key (%s)", async (modelPath) => {
    const files = await generate(modelPath);
    const catalogs = catalogKeys(files.get(CATALOG_PATH) as string);
    const emitted = emittedKeys(files);

    expect([...catalogs.keys()]).toEqual(["en", "pt-BR"]);
    expect(emitted.length).toBeGreaterThan(15);
    for (const [locale, keys] of catalogs) {
      expect([...keys].sort(), locale).toEqual(emitted);
      expect(new Set(keys).size, `${locale} has a duplicate key`).toBe(keys.length);
    }
  }, 60_000);

  it.each(MODELS)("uses no process-wide culture and no request localization machinery (%s)", async (modelPath) => {
    const files = await generate(modelPath);

    for (const [path, content] of files) {
      if (!path.endsWith(".cs")) {
        continue;
      }

      expect(content, path).not.toMatch(/CultureInfo\.Current|DefaultThread|RequestLocalization|AddLocalization|IStringLocalizer|ResourceManager/);
    }
  }, 60_000);

  it("generates byte-identical sources twice", async () => {
    const first = await generate(MODELS[0]);
    const second = await generate(MODELS[0]);

    expect([...second]).toEqual([...first]);
  }, 60_000);
});
