/**
 * PostgreSQL gate for the .NET Golden Path (ADR-120).
 *
 * The generated `efcore` tests run on SQLite, which never reports a SQLSTATE,
 * accepts a date with an offset and does not plan like PostgreSQL. This suite
 * generates an application with `persistence=efcore`, adds the C# tests of
 * `tests/fixtures/dotnet-postgresql` to its Bootstrap test project and runs them
 * against a real server, each one on a database it creates and drops.
 *
 * CODEGEN_POSTGRES_CONNECTION names the server, for example
 * `Host=127.0.0.1;Port=5432;Username=postgres;Password=...`. Opt-in locally:
 * without it, without the SDK or without the NuGet feed the suite skips with a
 * warning. CI sets CODEGEN_REQUIRE_POSTGRES_SMOKE=true so each of them fails
 * instead. A server that is named and does not answer always fails.
 */
import { execFile } from "node:child_process";
import { copyFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, describe, expect, it } from "vitest";
import {
  codedDiagnostics,
  detectDotNet,
  isFeedUnavailable,
  parseTestSummary,
  postgresConnection,
  postgresSmokeRequired,
  postgresUnavailableMessage,
  runDotNet,
  type DotNetResult,
} from "./support/DotNetSmokeSupport.js";
import { removeGeneratedProject } from "./support/NpmSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const fixtureDirectory = join(repoRoot, "tests", "fixtures", "dotnet-postgresql");
const testProject = "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj";

/** The tests of PostgreSqlTests.cs. All of them must run and pass; a skipped one is a failure. */
const POSTGRES_TEST_COUNT = 4;

let projectRoot: string | undefined;

function outputOf(result: DotNetResult): string {
  return `${result.stdout}\n${result.stderr}`;
}

/** Why the suite cannot run, or undefined once the test project is built. */
async function prepare(root: string): Promise<string | undefined> {
  const sdk = await detectDotNet(root);
  if (!sdk.available) return sdk.reason;

  const restored = await runDotNet(root, ["restore", testProject, "--disable-build-servers"]);
  if (isFeedUnavailable(restored)) return "the NuGet feed could not be reached";
  expect(restored.code, `restore\n${outputOf(restored)}`).toBe(0);

  const built = await runDotNet(root, ["build", testProject, "--no-restore", "--disable-build-servers", "-nologo"]);
  expect(built.code, `build\n${outputOf(built)}`).toBe(0);
  expect(codedDiagnostics(outputOf(built)), "build").toEqual([]);

  return undefined;
}

describe(".NET PostgreSQL smoke test", () => {
  afterAll(async () => {
    await removeGeneratedProject(projectRoot);
  }, 120_000);

  it("reports database errors, stores dates and reads the default page as designed on a real PostgreSQL", async ({ skip }) => {
    const unavailable = (reason: string): void => {
      const message = postgresUnavailableMessage(reason, postgresSmokeRequired());
      if (postgresSmokeRequired()) throw new Error(message);
      console.warn(message);
      skip(message);
    };

    if (postgresConnection() === undefined) { unavailable("CODEGEN_POSTGRES_CONNECTION is not set"); return; }

    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-postgresql-"));
    projectRoot = root;
    await execFileAsync(
      process.execPath,
      [cliEntryPoint, "generate", join(fixtureDirectory, "model.yaml"), "--profile", "dotnet-clean-architecture",
        "--option", "persistence=efcore", "--output", root],
      { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
    );
    await copyFile(
      join(fixtureDirectory, "PostgreSqlTests.cs"),
      join(root, "src", "test", "IntegrationTest.Bootstrap", "Commons", "PostgreSqlTests.cs"),
    );

    const reason = await prepare(root);
    if (reason !== undefined) { unavailable(reason); return; }

    const tested = await runDotNet(root, [
      "test",
      "--project",
      testProject,
      "--no-build",
      "--no-ansi",
      "--filter-class",
      "*.PostgreSqlTests",
      "--minimum-expected-tests",
      String(POSTGRES_TEST_COUNT),
    ]);
    expect(tested.code, `test\n${outputOf(tested)}`).toBe(0);
    expect(parseTestSummary(tested.stdout), `test summary\n${tested.stdout}`).toEqual({
      total: POSTGRES_TEST_COUNT,
      failed: 0,
      succeeded: POSTGRES_TEST_COUNT,
    });
    // Exceeds the sum of the budgets of restore, build and test (300 s each), so their errors win over this one.
  }, 960_000);
});
