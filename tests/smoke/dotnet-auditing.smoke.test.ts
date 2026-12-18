import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const profileId = "dotnet-clean-architecture";
const plainModel = "examples/wallet-service/model.yaml";
const auditedModel = "examples/audited-wallet-service/model.yaml";
const solution = "wallet-service.slnx";

const ADDED_PATHS = [
  "src/main/Bootstrap/Commons/TimeProviderClock.cs",
  "src/main/Core/Commons/Time/IClock.cs",
  "src/test/IntegrationTest.Bootstrap/Commons/TimeProviderClockTests.cs",
] as const;

async function listFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}

async function generate(root: string, model: string, efcore = false): Promise<void> {
  const args = [cliEntryPoint, "generate", model, "--profile", profileId];
  if (efcore) args.push("--option", "persistence=efcore");
  args.push("--output", root);
  await execFileAsync(process.execPath, args, { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
}

async function nativeValidation(root: string, expectedTests: number): Promise<void> {
  for (const args of [
    ["restore", solution],
    ["build", solution, "--no-restore"],
    ["test", "--solution", solution, "--no-build", "--no-restore", "--minimum-expected-tests", String(expectedTests)],
  ]) {
    const result = await execFileAsync("dotnet", args, { cwd: root, maxBuffer: 20 * 1024 * 1024 });
    expect(result.stderr, args.join(" ")).not.toMatch(/error [A-Z]+\d+/i);
  }
}

describe(".NET auditing smoke test", () => {
  it("adds exactly one Core clock and two Bootstrap artifacts while preserving plain output", async () => {
    const plainRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-audit-plain-"));
    const auditedRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-audit-audited-"));

    try {
      await generate(plainRoot, plainModel);
      await generate(auditedRoot, auditedModel);
      const before = new Set(await listFiles(plainRoot));
      const after = await listFiles(auditedRoot);

      expect(after.filter((path) => !before.has(path))).toEqual([...ADDED_PATHS].sort());
      expect([...before].filter((path) => !after.includes(path))).toEqual([]);
      expect(await readFile(join(auditedRoot, "src/main/Core/Commons/Time/IClock.cs"), "utf8"))
        .not.toContain("TimeProvider");
      expect(await readFile(join(auditedRoot, "src/main/Bootstrap/Commons/TimeProviderClock.cs"), "utf8"))
        .toContain("TimeProvider");
      for (const request of ["CreateWalletRequest.cs", "UpdateWalletRequest.cs", "PatchWalletRequest.cs"]) {
        const content = await readFile(join(auditedRoot, "src/main/EntryPoint.WebApi/Domains/Wallets/Models", request), "utf8");
        expect(content, request).not.toContain("createdAt");
        expect(content, request).not.toContain("updatedAt");
      }
      expect(await readFile(join(auditedRoot, "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletTombstoneResponse.cs"), "utf8"))
        .not.toContain("createdAt");
    } finally {
      await rm(plainRoot, { recursive: true, force: true });
      await rm(auditedRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it.each([
    ["memory", false, 171],
    ["efcore", true, 170],
  ] as const)("builds and tests the audited %s project", async (name, efcore, expectedTests) => {
    const root = await mkdtemp(join(tmpdir(), `ccg-dotnet-audit-${name}-`));

    try {
      await generate(root, auditedModel, efcore);
      expect(await listFiles(root)).toHaveLength(efcore ? 159 : 156);
      await nativeValidation(root, expectedTests);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 300_000);
});
