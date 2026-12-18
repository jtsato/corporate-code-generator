import { access, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { GenerateCommand } from "../../packages/cli/src/commands/GenerateCommand.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const modelPath = "examples/wallet-service/model.yaml";
const profileId = "dotnet-clean-architecture";

async function listFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll("\\", "/"))
    .sort();
}

async function snapshot(root: string): Promise<ReadonlyMap<string, string>> {
  const files = await listFiles(root);
  return new Map(await Promise.all(files.map(async (file) => [file, await readFile(join(root, file), "utf8")] as const)));
}

async function generate(root: string, ...options: readonly string[]): Promise<number> {
  return new GenerateCommand().execute({
    modelPath: resolve(repoRoot, modelPath),
    profileId,
    moduleIds: [],
    optionAssignments: new Map(options.map((option) => option.split("=", 2) as [string, string])),
    outputDirectory: root,
    dryRun: false,
  });
}

describe("dotnet EF Core persistence smoke test", () => {
  it("keeps memory as the exact default and emits deterministic PostgreSQL/SQLite artifacts for efcore", async () => {
    const defaultRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-default-"));
    const memoryRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-memory-"));
    const firstEfRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-efcore-"));
    const secondEfRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-efcore-"));

    try {
      expect(await generate(defaultRoot)).toBe(0);
      expect(await generate(memoryRoot, "persistence=memory")).toBe(0);
      const defaultSnapshot = await snapshot(defaultRoot);
      expect(await snapshot(memoryRoot)).toEqual(defaultSnapshot);
      expect(defaultSnapshot.size).toBe(126);

      expect(await generate(firstEfRoot, "persistence=efcore")).toBe(0);
      expect(await generate(secondEfRoot, "persistence=efcore")).toBe(0);
      const efSnapshot = await snapshot(firstEfRoot);
      expect(await snapshot(secondEfRoot)).toEqual(efSnapshot);
      expect(efSnapshot.size).toBe(129);

      await expect(access(join(firstEfRoot, "src/main/Infra.Persistence/Database/ApplicationDbContext.cs"))).resolves.toBeUndefined();
      await expect(access(join(firstEfRoot, "src/test/IntegrationTest.Infra.Persistence/Commons/EfCoreTestDatabase.cs"))).resolves.toBeUndefined();
      await expect(access(join(firstEfRoot, "src/test/IntegrationTest.Bootstrap/Commons/EfCoreWebApplicationFactory.cs"))).resolves.toBeUndefined();

      const packages = efSnapshot.get("Directory.Packages.props") as string;
      expect(packages).toContain('PackageVersion Include="Microsoft.EntityFrameworkCore" Version="10.0.16"');
      expect(packages).toContain('PackageVersion Include="Microsoft.EntityFrameworkCore.Sqlite" Version="10.0.16"');
      expect(packages).toContain('PackageVersion Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="10.0.0"');

      const compose = efSnapshot.get("docker-compose.yml") as string;
      expect(compose).toContain("image: postgres:18-alpine");
      expect(compose).toContain("condition: service_healthy");
      expect(compose).toContain("pg_isready -U app -d app");

      const repository = efSnapshot.get("src/main/Infra.Persistence/Domains/Wallets/Repositories/WalletRepository.cs") as string;
      expect(repository.indexOf("ApplyFilter(query, condition)")).toBeLessThan(repository.indexOf("LongCountAsync"));
      expect(repository).toContain("LongCountAsync(cancellationToken)");
      expect(repository).toContain("ToListAsync(cancellationToken)");
      expect(repository).not.toContain(".Result");
      expect(repository).not.toContain(".Wait(");

      const allGenerated = [...efSnapshot.values()].join("\n");
      expect(allGenerated).not.toMatch(/\b(?:Migrations|Migrate\(|dotnet ef)\b/);
      expect([...efSnapshot.entries()]
        .filter(([file]) => file.startsWith("src/main/Core/"))
        .map(([, content]) => content)
        .join("\n"))
        .not.toContain("Microsoft.EntityFrameworkCore");
      expect(efSnapshot.get("src/main/Infra.Persistence/Infra.Persistence.csproj")).toContain("Npgsql.EntityFrameworkCore.PostgreSQL");
    } finally {
      await Promise.all([
        rm(defaultRoot, { recursive: true, force: true }),
        rm(memoryRoot, { recursive: true, force: true }),
        rm(firstEfRoot, { recursive: true, force: true }),
        rm(secondEfRoot, { recursive: true, force: true }),
      ]);
    }
  }, 120_000);

  it("rejects an unsupported persistence value at the profile boundary", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-invalid-persistence-"));
    try {
      expect(await generate(outputRoot, "persistence=unsupported")).not.toBe(0);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);
});
