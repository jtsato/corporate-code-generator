/**
 * Native build gate for the .NET Golden Path (ADR-101 D2, ADR-102).
 *
 * Every module selection that includes `build` is generated and built with the
 * .NET SDK the generated `global.json` pins, so the guarantee "a selection with
 * `build` and a project-owning module produces a solution that builds" is
 * checked per selection, the counterpart of the NestJS per-module gate. It also
 * checks that nullable warnings really are errors, and that the adapter's
 * implicit-using type-name list still matches the installed reference pack.
 *
 * Opt-in locally; CI sets CODEGEN_REQUIRE_DOTNET_SMOKE=true so an absent SDK
 * fails instead of skipping.
 */
import { execFile } from "node:child_process";
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { IMPLICIT_USING_TYPE_NAMES } from "../../packages/adapter-dotnet/src/naming/ImplicitUsingTypeNames.js";
import {
  detectDotNet,
  dotnetSmokeRequired,
  dotnetSmokeTimeoutMs,
  runDotNet,
  unavailableMessage,
} from "./support/DotNetSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const profileId = "dotnet-clean-architecture";
const modelPath = "examples/wallet-service/model.yaml";
const solutionFile = "wallet-service.slnx";
const coreAssembly = "src/main/Core/bin/Debug/net10.0/Io.Github.Jtsato.Walletservice.Core.dll";
const listScript = join(repoRoot, "scripts", "dotnet", "list-implicit-using-type-names.cs");

/** `build` owns no project; every other module of the profile owns one. */
const PROJECT_OWNING_MODULES = ["core"] as const;

const DIAGNOSTIC = /(warning|error) CS\d{4}/;

/** `build` alone, then `build` with every non-empty subset of the project-owning modules. */
function selections(): readonly (readonly string[])[] {
  const subsets: string[][] = [[]];
  for (const moduleId of PROJECT_OWNING_MODULES) {
    subsets.push(...subsets.map((subset) => [...subset, moduleId]));
  }

  const unique = new Map<string, readonly string[]>();
  for (const subset of subsets) {
    const resolved = ["build", ...subset];
    unique.set([...resolved].sort().join(","), resolved);
  }

  return [...unique.values()];
}

async function generate(moduleIds: readonly string[], outputRoot: string): Promise<void> {
  const args = [cliEntryPoint, "generate", modelPath, "--profile", profileId, "--output", outputRoot];
  for (const moduleId of moduleIds) args.push("--module", moduleId);
  await execFileAsync(process.execPath, args, { cwd: repoRoot });
}

async function projectFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".csproj"))
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll("\\", "/"))
    .sort();
}

/** Parses `dotnet sln list`, which prints a header and a rule before the projects. */
function listedProjects(output: string): readonly string[] {
  const lines = output.split(/\r?\n/).map((line) => line.trim());
  const rule = lines.findIndex((line) => /^-+$/.test(line));
  if (rule < 0) return [];

  return lines
    .slice(rule + 1)
    .filter((line) => line.length > 0)
    .map((line) => line.replaceAll("\\", "/"))
    .sort();
}

async function withTemporaryRoot<T>(action: (root: string) => Promise<T>): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-build-"));
  try {
    return await action(root);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  }
}

/** Returns the SDK version to log, or undefined after skipping/throwing as policy says. */
async function resolveSdk(outputRoot: string): Promise<string | undefined> {
  const sdk = await detectDotNet(outputRoot);
  if (sdk.available) {
    console.log(`.NET SDK resolved by the generated global.json: ${sdk.version}`);

    return sdk.version;
  }

  const message = unavailableMessage(sdk.reason, dotnetSmokeRequired());
  if (dotnetSmokeRequired()) throw new Error(message);
  console.warn(message);

  return undefined;
}

describe("dotnet solution build smoke test", () => {
  it("builds every selection that includes build", async ({ skip }) => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();
    expect(selections()).toEqual([["build"], ["build", "core"]]);

    for (const moduleIds of selections()) {
      await withTemporaryRoot(async (outputRoot) => {
        await generate(moduleIds, outputRoot);

        const sdk = await resolveSdk(outputRoot);
        if (sdk === undefined) {
          skip(unavailableMessage("the SDK is unavailable", false));

          return;
        }

        const label = moduleIds.join("+");
        const build = await runDotNet(outputRoot, ["build", solutionFile, "--disable-build-servers", "-nologo"]);
        expect(build.code, `${label}\n${build.stdout}\n${build.stderr}`).toBe(0);
        expect(`${build.stdout}\n${build.stderr}`, label).not.toMatch(DIAGNOSTIC);

        const listed = await runDotNet(outputRoot, ["sln", solutionFile, "list"]);
        expect(listed.code, `${label}\n${listed.stdout}\n${listed.stderr}`).toBe(0);
        expect(listedProjects(listed.stdout), label).toEqual(await projectFiles(outputRoot));

        if (moduleIds.includes("core")) {
          await expect(access(join(outputRoot, ...coreAssembly.split("/")))).resolves.toBeUndefined();
        }
      });
    }
  }, dotnetSmokeTimeoutMs * 3);

  it("fails the build on a nullable warning, so the setting is not vacuous", async ({ skip }) => {
    await withTemporaryRoot(async (outputRoot) => {
      await generate(["build", "core"], outputRoot);

      if (await resolveSdk(outputRoot) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }

      await writeFile(
        join(outputRoot, "src", "main", "Core", "Probe.cs"),
        "namespace Probe;\n\npublic sealed class Holder\n{\n    public string Value { get; set; }\n}\n",
      );
      const build = await runDotNet(outputRoot, ["build", solutionFile, "--disable-build-servers", "-nologo"]);

      expect(build.code).not.toBe(0);
      expect(`${build.stdout}\n${build.stderr}`).toContain("error CS8618");
    });
  }, dotnetSmokeTimeoutMs);

  it("keeps the implicit-using type names in step with the installed reference pack", async ({ skip }) => {
    await withTemporaryRoot(async (outputRoot) => {
      await generate(["build"], outputRoot);

      if (await resolveSdk(outputRoot) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }

      const listing = join(outputRoot, "implicit-using-type-names.txt");
      await mkdir(dirname(listing), { recursive: true });
      const run = await runDotNet(outputRoot, ["run", listScript, "--", listing]);
      expect(run.code, `${run.stdout}\n${run.stderr}`).toBe(0);

      const derived = (await readFile(listing, "utf8"))
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.split("\t") as [string, string]);
      const adapter = [...IMPLICIT_USING_TYPE_NAMES.entries()];

      expect(derived.length).toBeGreaterThan(0);
      expect(adapter).toEqual(derived);
    });
  }, dotnetSmokeTimeoutMs);
});
