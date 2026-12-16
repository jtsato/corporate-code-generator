/**
 * Generated-project execution gate for the .NET Golden Path (ADR-106 D6).
 *
 * The sibling suites compare generated artifacts against approved goldens
 * (`dotnet-clean-architecture.smoke.test.ts`) and build and test every module
 * selection (`dotnet-solution-build.smoke.test.ts`). This suite proves the
 * generated application also boots and serves: it generates the whole profile,
 * restores, builds and tests it with the .NET SDK, starts the built Bootstrap
 * assembly on an ephemeral loopback port and exercises it over HTTP, the
 * counterpart of the NestJS generated-project gate (ADR-073).
 *
 * The generated repository is in memory for the lifetime of the server process,
 * so a record one test creates stays visible to the tests after it.
 *
 * Restore needs the NuGet feed. Opt-in locally: an absent SDK or an unreachable
 * feed skips with a warning. CI sets CODEGEN_REQUIRE_DOTNET_SMOKE=true so either
 * fails instead.
 */
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { access, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  codedDiagnostics,
  detectDotNet,
  dotnetSmokeRequired,
  isFeedUnavailable,
  parseTestSummary,
  runDotNet,
  spawnGeneratedDotNetServer,
  unavailableMessage,
  type DotNetResult,
} from "./support/DotNetSmokeSupport.js";
import {
  awaitServerReadiness,
  removeGeneratedProject,
  reserveEphemeralPort,
  stopGeneratedNodeServer,
  type GeneratedServer,
} from "./support/NpmSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const profileId = "dotnet-clean-architecture";
const modelPath = "examples/wallet-service/model.yaml";
const solutionFile = "wallet-service.slnx";
const rootNamespace = "Io.Github.Jtsato.Walletservice";
const subject = ".NET generated project smoke";
const bootstrapDirectory = join("src", "main", "Bootstrap", "bin", "Debug", "net10.0");
const bootstrapAssembly = `${rootNamespace}.Bootstrap.dll`;

/** The whole wallet profile: Core 6, infra-persistence 6, web-api 11 and Bootstrap 3 tests. */
const WALLET_TEST_COUNT = 26;

let projectRoot: string | undefined;
let server: GeneratedServer | undefined;
let skipReason: string | undefined;

function outputOf(result: DotNetResult): string {
  return `${result.stdout}\n${result.stderr}`;
}

/** Returns false after recording the reason to skip; throws when CI requires the toolchain. */
function recordUnavailable(reason: string): false {
  const message = unavailableMessage(reason, dotnetSmokeRequired(), subject);
  if (dotnetSmokeRequired()) throw new Error(message);
  console.warn(message);
  skipReason = message;

  return false;
}

async function prepare(root: string): Promise<boolean> {
  const sdk = await detectDotNet(root);
  if (!sdk.available) return recordUnavailable(sdk.reason);
  console.log(`.NET SDK resolved by the generated global.json: ${sdk.version}`);

  const restored = await runDotNet(root, ["restore", solutionFile, "--disable-build-servers"]);
  if (isFeedUnavailable(restored)) return recordUnavailable("the NuGet feed could not be reached");
  expect(restored.code, `restore\n${outputOf(restored)}`).toBe(0);
  expect(codedDiagnostics(outputOf(restored)), "restore").toEqual([]);

  const built = await runDotNet(root, ["build", solutionFile, "--no-restore", "--disable-build-servers", "-nologo"]);
  expect(built.code, `build\n${outputOf(built)}`).toBe(0);
  expect(codedDiagnostics(outputOf(built)), "build").toEqual([]);

  const tested = await runDotNet(root, [
    "test",
    "--solution",
    solutionFile,
    "--no-build",
    "--no-ansi",
    "--minimum-expected-tests",
    String(WALLET_TEST_COUNT),
  ]);
  expect(tested.code, `test\n${outputOf(tested)}`).toBe(0);
  expect(codedDiagnostics(outputOf(tested)), "test").toEqual([]);
  expect(parseTestSummary(tested.stdout), `test summary\n${tested.stdout}`).toEqual({
    total: WALLET_TEST_COUNT,
    failed: 0,
    succeeded: WALLET_TEST_COUNT,
  });

  return true;
}

async function postWallet(running: GeneratedServer, body: string): Promise<Response> {
  return await fetch(`${running.baseUrl}/wallets`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

interface ErrorBody {
  readonly code: number;
  readonly message: string;
  readonly fields: readonly { readonly name: string; readonly message: string }[];
}

describe(".NET generated project smoke test", () => {
  beforeAll(async () => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();

    projectRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-generated-project-"));
    await execFileAsync(
      process.execPath,
      [cliEntryPoint, "generate", modelPath, "--profile", profileId, "--output", projectRoot],
      { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
    );

    if (!await prepare(projectRoot)) return;

    const port = await reserveEphemeralPort();
    const directory = join(projectRoot, bootstrapDirectory);
    // Published before readiness is awaited, so teardown can reach the process even if
    // this hook is cut short while the server is still starting.
    server = spawnGeneratedDotNetServer(bootstrapAssembly, directory, port);
    // Any answer proves the listener is up; the framework's own 404 for "/" is the one expected.
    await awaitServerReadiness(server);
    // Exceeds the sum of the helpers' own budgets (restore, build and test each allow 300 s), so their errors win over this one.
  }, 1_320_000);

  afterAll(async () => {
    await stopGeneratedNodeServer(server);
    await removeGeneratedProject(projectRoot);
  }, 120_000);

  it("builds the Bootstrap assembly with its settings and starts it in Production on the requested address", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const root = projectRoot as string;
    const running = server as GeneratedServer;
    const directory = join(root, bootstrapDirectory);

    await expect(access(join(directory, bootstrapAssembly))).resolves.toBeUndefined();
    await expect(access(join(directory, `${rootNamespace}.Bootstrap.runtimeconfig.json`))).resolves.toBeUndefined();
    await expect(readFile(join(directory, "appsettings.json"), "utf8")).resolves.toBe(
      await readFile(join(root, "src", "main", "Bootstrap", "appsettings.json"), "utf8"),
    );

    expect(running.hasExited(), running.output()).toBe(false);
    expect(running.output()).toContain("Hosting environment: Production");
    expect(running.output()).toContain(`Now listening on: ${running.baseUrl}`);
  }, 30_000);

  it("creates a wallet and reads it back", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const identifier = randomUUID();
    const body = JSON.stringify({ id: identifier, balance: 125.5 });

    const created = await postWallet(running, body);
    expect(created.status, running.output()).toBe(201);
    expect(created.headers.get("location")).toBe(`/wallets/${identifier}`);
    await expect(created.text()).resolves.toBe(body);

    const read = await fetch(`${running.baseUrl}/wallets/${identifier}`);
    expect(read.status, running.output()).toBe(200);
    await expect(read.text()).resolves.toBe(body);
  }, 30_000);

  it("answers an unknown wallet with the not-found contract", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    const missing = await fetch(`${running.baseUrl}/wallets/${randomUUID()}`);
    expect(missing.status, running.output()).toBe(404);
    await expect(missing.json()).resolves.toEqual({ code: 404, message: "Wallet was not found.", fields: [] });
  }, 30_000);

  it("rejects invalid requests with the field they concern and never echoes the rejected value", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const validIdentifier = randomUUID();

    const rejectedRoute = await fetch(`${running.baseUrl}/wallets/not-a-uuid`);
    expect(rejectedRoute.status, running.output()).toBe(400);
    const routeText = await rejectedRoute.text();
    expect((JSON.parse(routeText) as ErrorBody).fields).toEqual([{ name: "id", message: "Invalid value." }]);
    expect(routeText).not.toContain("not-a-uuid");

    const empty = await postWallet(running, "{}");
    expect(empty.status, running.output()).toBe(400);
    expect(((await empty.json()) as ErrorBody).fields).toEqual([
      { name: "id", message: "Identifier is required." },
      { name: "balance", message: "Balance is required." },
    ]);

    const mistypedIdentifier = await postWallet(running, JSON.stringify({ id: "rejected-value", balance: 1.5 }));
    expect(mistypedIdentifier.status, running.output()).toBe(400);
    const identifierText = await mistypedIdentifier.text();
    expect((JSON.parse(identifierText) as ErrorBody).fields).toEqual([{ name: "id", message: "Invalid value." }]);
    expect(identifierText).not.toContain("rejected-value");

    const mistypedBalance = await postWallet(running, JSON.stringify({ id: validIdentifier, balance: "12" }));
    expect(mistypedBalance.status, running.output()).toBe(400);
    const balanceText = await mistypedBalance.text();
    expect((JSON.parse(balanceText) as ErrorBody).fields).toEqual([{ name: "balance", message: "Invalid value." }]);
    expect(balanceText).not.toContain("\"12\"");
  }, 30_000);

  it("answers a duplicate identifier with the internal server error contract and no detail", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const body = JSON.stringify({ id: randomUUID(), balance: 10 });

    const first = await postWallet(running, body);
    expect(first.status, running.output()).toBe(201);
    await first.text();

    const duplicate = await postWallet(running, body);
    expect(duplicate.status, running.output()).toBe(500);
    await expect(duplicate.json()).resolves.toEqual({ code: 500, message: "Internal server error.", fields: [] });
  }, 30_000);

  it("serves the OpenAPI document of every generated operation", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    const response = await fetch(`${running.baseUrl}/openapi/v1.json`);
    expect(response.status, running.output()).toBe(200);
    const document = (await response.json()) as {
      readonly openapi: string;
      readonly paths: Record<string, Record<string, { readonly operationId: string }>>;
    };

    expect(document.openapi).toBe("3.1.1");
    expect(Object.keys(document.paths).sort()).toEqual(["/wallets", "/wallets/{id}"]);
    expect(document.paths["/wallets"]?.["post"]?.operationId).toBe("CreateWallet");
    expect(document.paths["/wallets/{id}"]?.["get"]?.operationId).toBe("GetWalletById");
  }, 30_000);
});
