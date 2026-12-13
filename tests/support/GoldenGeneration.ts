import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { FilePlan } from "@corporate-code-generator/core";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Generated dotfiles are stored without their leading dot so they do not act as
 * live ignore files (or get swallowed by this repository's own ignore rules)
 * inside the golden trees. This is the same convention the smoke suites use.
 */
const DOTLESS_GOLDEN_FILES: ReadonlyMap<string, string> = new Map([
  ["gitignore", ".gitignore"],
  ["dockerignore", ".dockerignore"],
  ["env.example", ".env.example"],
  ["env.development", ".env.development"],
  ["env.test", ".env.test"],
  ["env.production", ".env.production"],
]);

export interface GoldenTreeCase {
  /** Directory name under tests/golden. */
  readonly tree: string;
  readonly modelPath: string;
  readonly profileId: string;
  /** `--option id=value` assignments. */
  readonly options?: readonly (readonly [string, string])[];
  /**
   * Golden path (relative to the tree, `/`-separated) to generated target path.
   * Defaults to `<module>/<target path>` with the dotless convention reverted.
   */
  readonly explicitTargets?: ReadonlyMap<string, string>;
}

interface GoldenFile {
  readonly module: string;
  readonly goldenPath: string;
  readonly targetPath: string;
}

function normalizeLineEndings(content: string): string {
  return content.replaceAll("\r\n", "\n");
}

function listGoldenFiles(testCase: GoldenTreeCase): readonly GoldenFile[] {
  const treeRoot = join(repoRoot, "tests", "golden", testCase.tree);
  const entries = readdirSync(treeRoot, { recursive: true, withFileTypes: true });
  const files: GoldenFile[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const goldenPath = join(entry.parentPath, entry.name).slice(treeRoot.length + 1).replaceAll("\\", "/");
    const [module, ...rest] = goldenPath.split("/");
    const relative = rest.join("/");
    const targetPath = testCase.explicitTargets?.get(goldenPath)
      ?? (rest.length === 1 ? DOTLESS_GOLDEN_FILES.get(relative) ?? relative : relative);
    files.push({ module: module as string, goldenPath, targetPath });
  }
  return files.sort((left, right) => left.goldenPath.localeCompare(right.goldenPath));
}

async function generatePlan(testCase: GoldenTreeCase): Promise<ReadonlyMap<string, string>> {
  let captured: FilePlan | undefined;
  const command = new GenerateCommand(async (plan) => { captured = plan; });
  const exitCode = await command.execute({
    modelPath: resolve(repoRoot, testCase.modelPath),
    profileId: testCase.profileId,
    moduleIds: [],
    optionAssignments: new Map(testCase.options ?? []),
    outputDirectory: "generated-in-memory",
    dryRun: false,
  });
  expect(exitCode).toBe(0);
  expect(captured).toBeDefined();
  return new Map((captured as FilePlan).operations.map((operation) => [operation.targetPath, operation.content]));
}

/**
 * Generates the whole profile in-process (no CLI spawn, no filesystem writes)
 * and compares every file stored in the golden tree with the planned content.
 * One `it` per golden module directory, plus a final check that no golden
 * file was left unmatched.
 */
export function describeGoldenTree(testCase: GoldenTreeCase): void {
  const goldenFiles = listGoldenFiles(testCase);
  const modules = [...new Set(goldenFiles.map((file) => file.module))];
  let plan: ReadonlyMap<string, string>;

  describe(`golden tree ${testCase.tree}`, () => {
    beforeAll(async () => { plan = await generatePlan(testCase); }, 120_000);

    it("has golden files to compare", () => {
      expect(goldenFiles.length).toBeGreaterThan(0);
    });

    for (const module of modules) {
      it(`matches every golden file of module ${module}`, () => {
        const moduleFiles = goldenFiles.filter((file) => file.module === module);
        expect(moduleFiles.length).toBeGreaterThan(0);
        for (const file of moduleFiles) {
          const generated = plan.get(file.targetPath);
          expect(generated, `${file.goldenPath} has no generated counterpart ${file.targetPath}`).toBeDefined();
          const golden = readFileSync(join(repoRoot, "tests", "golden", testCase.tree, ...file.goldenPath.split("/")), "utf8");
          expect(normalizeLineEndings(generated as string), file.goldenPath).toBe(normalizeLineEndings(golden));
        }
      });
    }

    it("leaves no golden file unmatched", () => {
      const unmatched = goldenFiles.filter((file) => !plan.has(file.targetPath)).map((file) => file.goldenPath);
      expect(unmatched).toEqual([]);
      const targets = goldenFiles.map((file) => file.targetPath);
      expect(new Set(targets).size).toBe(goldenFiles.length);
    });
  });
}
