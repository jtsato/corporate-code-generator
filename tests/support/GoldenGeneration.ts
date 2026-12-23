import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import type { FilePlan } from "@corporate-code-generator/core";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Generated dotfiles are stored without their leading dot so they do not act as
 * live ignore files (or get swallowed by this repository's own ignore rules)
 * inside the golden trees. This is the same convention the smoke suites use.
 */
const DOTLESS_GOLDEN_FILES: ReadonlyMap<string, string> = new Map([
  ["dockerfile", "Dockerfile"],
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

/** The files a profile generates for a model, by target path. Generates in-process and writes nothing. */
export async function generatePlan(
  testCase: Pick<GoldenTreeCase, "modelPath" | "profileId" | "options">,
): Promise<ReadonlyMap<string, string>> {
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

export interface GoldenTreeFixture {
  /** Distinct golden module directories, in golden path order. */
  readonly modules: readonly string[];
  readonly goldenFileCount: number;
  /** Generates the whole profile in-process (no CLI spawn, no filesystem writes). */
  generate(): Promise<void>;
  expectModuleMatches(module: string): void;
  /** Golden paths with no generated counterpart. */
  unmatchedGoldenFiles(): readonly string[];
  /** Generated target paths claimed by more than one golden file. */
  duplicateTargets(): readonly string[];
}

/**
 * Prepares the comparison of a golden tree against in-process generation.
 * Test files register their own `describe`/`it` calls and delegate the
 * generation and the strict file-by-file assertions to this fixture.
 */
export function createGoldenTreeFixture(testCase: GoldenTreeCase): GoldenTreeFixture {
  const goldenFiles = listGoldenFiles(testCase);
  let plan: ReadonlyMap<string, string> = new Map();

  return {
    modules: [...new Set(goldenFiles.map((file) => file.module))],
    goldenFileCount: goldenFiles.length,
    async generate() { plan = await generatePlan(testCase); },
    expectModuleMatches(module: string) {
      const moduleFiles = goldenFiles.filter((file) => file.module === module);
      expect(moduleFiles.length).toBeGreaterThan(0);
      for (const file of moduleFiles) {
        const generated = plan.get(file.targetPath);
        expect(generated, `${file.goldenPath} has no generated counterpart ${file.targetPath}`).toBeDefined();
        const golden = readFileSync(join(repoRoot, "tests", "golden", testCase.tree, ...file.goldenPath.split("/")), "utf8");
        expect(generated as string, file.goldenPath).toBe(golden);
      }
    },
    unmatchedGoldenFiles() {
      return goldenFiles.filter((file) => !plan.has(file.targetPath)).map((file) => file.goldenPath);
    },
    duplicateTargets() {
      const targets = goldenFiles.map((file) => file.targetPath);
      return [...new Set(targets.filter((target, index) => targets.indexOf(target) !== index))];
    },
  };
}
