/**
 * PostgreSQL gate for the .NET Golden Path (ADR-120).
 *
 * The generated `efcore` tests run on SQLite, which never reports a SQLSTATE,
 * accepts a date with an offset, always compares bytes and does not plan like
 * PostgreSQL. This suite generates an application with `persistence=efcore`, adds
 * the C# tests of `tests/fixtures/dotnet-postgresql` to its Bootstrap test project
 * and runs them against a real server, each one on a database it creates and drops.
 *
 * It does the same for a model with relationships, whose rules need the row locks of
 * PostgreSQL (ADR-135): the generated race tests, and fixed interleavings that do not
 * depend on luck. Two controls edit the generated source, one without the locks and one
 * with the locks in another order, and must make those interleavings fail.
 *
 * CODEGEN_POSTGRES_CONNECTION names the server, for example
 * `Host=127.0.0.1;Port=5432;Username=postgres;Password=...`. Opt-in locally:
 * without it, without the SDK or without the NuGet feed the suite skips with a
 * warning. CI sets CODEGEN_REQUIRE_POSTGRES_SMOKE=true so each of them fails
 * instead. A server that is named and does not answer always fails.
 */
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, writeFile } from "node:fs/promises";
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
const POSTGRES_TEST_COUNT = 5;

const persistenceTestProject = "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj";

/** The tests of RelationshipLockTests.cs. */
const LOCK_TEST_COUNT = 8;

/** Two generated race tests for each of the four relationships, and one more for the two whose child and parent share a parent. */
const RACE_TEST_COUNT = 10;

const projectRoots: string[] = [];

function outputOf(result: DotNetResult): string {
  return `${result.stdout}\n${result.stderr}`;
}

async function build(root: string, project: string): Promise<void> {
  const built = await runDotNet(root, ["build", project, "--no-restore", "--disable-build-servers", "-nologo"]);
  expect(built.code, `build\n${outputOf(built)}`).toBe(0);
  expect(codedDiagnostics(outputOf(built)), "build").toEqual([]);
}

/** Why the suite cannot run, or undefined once the test project is built. */
async function prepare(root: string, project: string): Promise<string | undefined> {
  const sdk = await detectDotNet(root);
  if (!sdk.available) return sdk.reason;

  const restored = await runDotNet(root, ["restore", project, "--disable-build-servers"]);
  if (isFeedUnavailable(restored)) return "the NuGet feed could not be reached";
  expect(restored.code, `restore\n${outputOf(restored)}`).toBe(0);

  await build(root, project);

  return undefined;
}

/** Runs these classes of the relationship application; `--fail-skips` because a skipped race test proves nothing. */
async function runRelationshipTests(root: string, ...classes: readonly string[]): Promise<DotNetResult> {
  return await runDotNet(
    root,
    ["test", "--project", persistenceTestProject, "--no-build", "--no-ansi", "--fail-skips", "on", "--filter-class", ...classes],
    undefined,
    { POSTGRES_TEST_CONNECTION: postgresConnection() },
  );
}

/** Runs the fixed interleavings on an edited copy of one generated file, and restores the file. */
async function withEdit(root: string, file: string, edit: (source: string) => string): Promise<DotNetResult> {
  const path = join(root, "src", "main", "Infra.Persistence", "Domains", file);
  const source = await readFile(path, "utf8");
  const edited = edit(source);
  // An edit that no longer matches the generated source would leave a control that proves nothing.
  expect(edited, `the control does not change ${file}`).not.toBe(source);
  await writeFile(path, edited, "utf8");
  try {
    await build(root, persistenceTestProject);

    return await runRelationshipTests(root, "*.RelationshipLockTests");
  } finally {
    await writeFile(path, source, "utf8");
  }
}

function occurrences(output: string, pattern: RegExp): number {
  return output.match(pattern)?.length ?? 0;
}

function expectOneDeadlock(result: DotNetResult, test: string): void {
  expect(result.stdout, outputOf(result)).toContain("40P01: deadlock detected");
  expect(result.stdout, outputOf(result)).toMatch(new RegExp(`^failed .*\\.${test} `, "m"));
  expect(parseTestSummary(result.stdout)).toEqual({ total: LOCK_TEST_COUNT, failed: 1, succeeded: LOCK_TEST_COUNT - 1 });
}

/** Reports why the suite does not run: it fails when CI requires it and skips otherwise. */
function unavailable(reason: string, skip: (note?: string) => void): void {
  const message = postgresUnavailableMessage(reason, postgresSmokeRequired());
  if (postgresSmokeRequired()) throw new Error(message);
  console.warn(message);
  skip(message);
}

describe(".NET PostgreSQL smoke test", () => {
  afterAll(async () => {
    for (const root of projectRoots) await removeGeneratedProject(root);
  }, 120_000);

  it("reports database errors, stores dates, sorts text and reads the default page as designed on a real PostgreSQL", async ({ skip }) => {
    if (postgresConnection() === undefined) { unavailable("CODEGEN_POSTGRES_CONNECTION is not set", skip); return; }

    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-postgresql-"));
    projectRoots.push(root);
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

    const reason = await prepare(root, testProject);
    if (reason !== undefined) { unavailable(reason, skip); return; }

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

  it("keeps every child with its parent and avoids deadlocks under concurrent requests", async ({ skip }) => {
    if (postgresConnection() === undefined) { unavailable("CODEGEN_POSTGRES_CONNECTION is not set", skip); return; }

    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-postgresql-relationships-"));
    projectRoots.push(root);
    await execFileAsync(
      process.execPath,
      [cliEntryPoint, "generate", join(fixtureDirectory, "relationships.yaml"), "--profile", "dotnet-clean-architecture",
        "--option", "persistence=efcore", "--output", root],
      { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
    );
    await copyFile(
      join(fixtureDirectory, "RelationshipLockTests.cs"),
      join(root, "src", "test", "IntegrationTest.Infra.Persistence", "Commons", "RelationshipLockTests.cs"),
    );

    const reason = await prepare(root, persistenceTestProject);
    if (reason !== undefined) { unavailable(reason, skip); return; }

    const tested = await runRelationshipTests(root, "*RaceTests", "*.RelationshipLockTests");
    expect(tested.code, `test\n${outputOf(tested)}`).toBe(0);
    expect(parseTestSummary(tested.stdout), `test summary\n${tested.stdout}`).toEqual({
      total: RACE_TEST_COUNT + LOCK_TEST_COUNT,
      failed: 0,
      succeeded: RACE_TEST_COUNT + LOCK_TEST_COUNT,
    });

    const withoutLocks = await withEdit(root, "Customers/Repositories/CustomerRepository.cs", (source) =>
      source.replace(" FOR UPDATE", ""));
    // Restoring a child writes no foreign key, so without the lock it does not even wait: started first, it is only seen not to.
    expect(occurrences(withoutLocks.stdout, /orphans: 1 active order of a deleted customer/g), outputOf(withoutLocks)).toBe(5);
    expect(occurrences(withoutLocks.stdout, /a request did not wait for the row of the parent/g), outputOf(withoutLocks)).toBe(1);
    expect(parseTestSummary(withoutLocks.stdout)).toEqual({ total: LOCK_TEST_COUNT, failed: 6, succeeded: 2 });

    const unsorted = await withEdit(root, "Customers/Repositories/CustomerRepository.cs", (source) =>
      source.replace(".Distinct().Order()", ".Distinct()"));
    expectOneDeadlock(unsorted, "LocksTwoParentsOfOneTypeInOneOrder");

    const reversed = await withEdit(root, "Orders/Providers/UpdateOrderProvider.cs", (source) =>
      source.replace(/(.*await customerRepository\.LockAsync.*\n)(.*await regionRepository\.LockAsync.*\n)/, "$2$1"));
    expectOneDeadlock(reversed, "LocksParentsOfDifferentTypesInOneOrder");
    // Exceeds the sum of the budgets of its restore, four builds and four test runs (300 s each).
  }, 2_760_000);
});
