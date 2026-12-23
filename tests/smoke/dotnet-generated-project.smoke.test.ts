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
import { access, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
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

/** The whole wallet profile: Core 40, infra-persistence 47, web-api 78 and Bootstrap 9 tests. */
const WALLET_TEST_COUNT = 174;

/** The composite-unique-service example (ADR-114): a second project whose Product has a unique group. */
const compositeModelPath = "examples/composite-unique-service/model.yaml";
const compositeSolutionFile = "composite-unique-service.slnx";
const compositeRootNamespace = "Io.Github.Jtsato.Compositeuniqueservice";

/** The whole composite profile, measured on a fresh generation. */
const COMPOSITE_TEST_COUNT = 181;

/**
 * Two relationships to one parent, one of them optional, a chain of parents and audited children.
 */
const relationshipModelPath = "tests/fixtures/dotnet-relationships-rich-model.yaml";
const relationshipSolutionFile = "rich-service.slnx";

/** The whole relationship profile per persistence option, measured on a fresh generation. */
const RELATIONSHIP_TEST_COUNTS = [["memory", 617, 0], ["efcore", 622, 8]] as const;

/** The relationship example of the README, whose Order requires a Customer. */
const exampleModelPath = "examples/customer-order-service/model.yaml";
const exampleRootNamespace = "Io.Github.Jtsato.Customerorderservice";

/** The whole example with the default persistence, measured on a fresh generation. */
const EXAMPLE_TEST_COUNT = 321;

/** The example under a root whose segments are the first words of the qualified names of the generated code (ADR-136). */
const SHADOWING_NAMESPACE = "core.system.microsoft";
const SHADOWING_TEST_COUNTS = [["memory", EXAMPLE_TEST_COUNT, 0], ["efcore", 327, 2]] as const;

/** Bounds every request of the relationship walk, so a server that hangs is still stopped by the test. */
const REQUEST_TIMEOUT_MS = 10_000;

/** The balances of the two wallets the paging and filtering tests look for; no other test creates them. */
const FIRST_BALANCE = 7001.25;
const SECOND_BALANCE = 7002.5;
const PAIR_FILTER = "filter=balance:in:7001.25,7002.5";

let projectRoot: string | undefined;
let server: GeneratedServer | undefined;
let developmentServer: GeneratedServer | undefined;
let skipReason: string | undefined;
let pair: Promise<readonly [string, string]> | undefined;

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

async function prepare(root: string, solution: string = solutionFile, expectedTests: number = WALLET_TEST_COUNT, expectedSkips = 0): Promise<boolean> {
  const sdk = await detectDotNet(root);
  if (!sdk.available) return recordUnavailable(sdk.reason);
  console.log(`.NET SDK resolved by the generated global.json: ${sdk.version}`);

  const restored = await runDotNet(root, ["restore", solution, "--disable-build-servers"]);
  if (isFeedUnavailable(restored)) return recordUnavailable("the NuGet feed could not be reached");
  expect(restored.code, `restore\n${outputOf(restored)}`).toBe(0);
  expect(codedDiagnostics(outputOf(restored)), "restore").toEqual([]);

  const built = await runDotNet(root, ["build", solution, "--no-restore", "--disable-build-servers", "-nologo"]);
  expect(built.code, `build\n${outputOf(built)}`).toBe(0);
  expect(codedDiagnostics(outputOf(built)), "build").toEqual([]);

  const tested = await runDotNet(root, [
    "test",
    "--solution",
    solution,
    "--no-build",
    "--no-ansi",
    "--minimum-expected-tests",
    String(expectedTests - expectedSkips),
  ]);
  expect(tested.code, `test\n${outputOf(tested)}`).toBe(0);
  expect(codedDiagnostics(outputOf(tested)), "test").toEqual([]);
  expect(parseTestSummary(tested.stdout), `test summary\n${tested.stdout}`).toEqual({
    total: expectedTests,
    failed: 0,
    succeeded: expectedTests - expectedSkips,
  });

  return true;
}

async function postWallet(running: GeneratedServer, body: string, acceptLanguage?: string): Promise<Response> {
  return await fetch(`${running.baseUrl}/wallets`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(acceptLanguage === undefined ? {} : { "accept-language": acceptLanguage }),
    },
    body,
  });
}

/**
 * Creates, once, the two wallets the page tests read, first then second. The server is
 * shared and in memory, so the tests find them by balance and not by position, and any of
 * them can run first.
 */
function createPair(running: GeneratedServer): Promise<readonly [string, string]> {
  pair ??= (async () => {
    const first = randomUUID();
    const second = randomUUID();

    for (const [id, balance] of [[first, FIRST_BALANCE], [second, SECOND_BALANCE]] as const) {
      const created = await postWallet(running, JSON.stringify({ id, balance }));
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }

    return [first, second] as const;
  })();

  return pair;
}

interface PageBody {
  readonly items: readonly { readonly id: string; readonly balance: number }[];
  readonly page: number;
  readonly size: number;
  readonly totalItems: number;
  readonly totalPages: number;
}

async function getPage(running: GeneratedServer, query: string): Promise<{ readonly status: number; readonly text: string }> {
  const response = await fetch(`${running.baseUrl}/wallets?${query}`);

  return { status: response.status, text: await response.text() };
}

async function pageOf(running: GeneratedServer, query: string): Promise<PageBody> {
  const { status, text } = await getPage(running, query);
  expect(status, `${query}\n${running.output()}`).toBe(200);

  return JSON.parse(text) as PageBody;
}

async function deletedPageOf(running: GeneratedServer, query?: string): Promise<PageBody> {
  const response = await fetch(`${running.baseUrl}/wallets/deleted${query === undefined ? "" : `?${query}`}`);
  const text = await response.text();
  expect(response.status, `${query ?? ""}\n${running.output()}`).toBe(200);

  return JSON.parse(text) as PageBody;
}

async function sendWallet(
  running: GeneratedServer,
  method: "PUT" | "PATCH" | "DELETE",
  id: string,
  body?: string,
  acceptLanguage?: string,
): Promise<Response> {
  return await fetch(`${running.baseUrl}/wallets/${id}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(acceptLanguage === undefined ? {} : { "accept-language": acceptLanguage }),
    },
    ...(body === undefined ? {} : { body }),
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
    await stopGeneratedNodeServer(developmentServer);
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

  it("replaces a wallet, updates it partially and keeps its position in the page", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const first = randomUUID();
    const second = randomUUID();
    const query = `filter=id:in:${first},${second}`;

    for (const [id, balance] of [[first, 8001.5], [second, 8002.5]] as const) {
      const created = await postWallet(running, JSON.stringify({ id, balance }));
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }

    // The path identifier wins: the one in the body is ignored.
    const replaced = await sendWallet(running, "PUT", first, JSON.stringify({ id: randomUUID(), balance: 8003.25 }));
    expect(replaced.status, running.output()).toBe(200);
    expect(await replaced.json()).toEqual({ id: first, balance: 8003.25 });
    const read = await fetch(`${running.baseUrl}/wallets/${first}`);
    expect(await read.json()).toEqual({ id: first, balance: 8003.25 });
    expect(await pageOf(running, query)).toEqual({
      items: [{ id: first, balance: 8003.25 }, { id: second, balance: 8002.5 }],
      page: 0,
      size: 20,
      totalItems: 2,
      totalPages: 1,
    });

    const patched = await sendWallet(running, "PATCH", first, JSON.stringify({ balance: 8004 }));
    expect(patched.status, running.output()).toBe(200);
    expect(await patched.json()).toEqual({ id: first, balance: 8004 });

    const emptyPatch = await sendWallet(running, "PATCH", first, "{}");
    expect(emptyPatch.status, running.output()).toBe(400);
    expect((await emptyPatch.json()) as ErrorBody).toEqual({
      code: 400,
      message: "Invalid request.",
      fields: [{ name: "command", message: "At least one field must be provided." }],
    });

    const nulled = await sendWallet(running, "PATCH", first, JSON.stringify({ balance: null }));
    expect(nulled.status, running.output()).toBe(400);
    expect(((await nulled.json()) as ErrorBody).fields).toEqual([{ name: "balance", message: "Balance is required." }]);
    expect(await (await fetch(`${running.baseUrl}/wallets/${first}`)).json()).toEqual({ id: first, balance: 8004 });
  }, 30_000);

  it("deletes a wallet with no body and answers it as not found afterwards", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const kept = randomUUID();
    const removed = randomUUID();
    const query = `filter=id:in:${kept},${removed}`;

    for (const [id, balance] of [[kept, 8101.5], [removed, 8102.5]] as const) {
      const created = await postWallet(running, JSON.stringify({ id, balance }));
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }
    expect((await pageOf(running, query)).totalItems).toBe(2);

    const deleted = await sendWallet(running, "DELETE", removed);
    expect(deleted.status, running.output()).toBe(204);
    await expect(deleted.text()).resolves.toBe("");

    const read = await fetch(`${running.baseUrl}/wallets/${removed}`);
    expect(read.status, running.output()).toBe(404);
    await read.text();
    const tombstone = await fetch(`${running.baseUrl}/wallets/deleted/${removed}`);
    expect(tombstone.status, running.output()).toBe(200);
    const tombstoneBody = (await tombstone.json()) as { id: string; balance: number; deletedAt: string };
    expect(tombstoneBody.id).toBe(removed);
    expect(tombstoneBody.balance).toBe(8102.5);
    expect(tombstoneBody.deletedAt).toMatch(/T/);
    const deletedPage = await deletedPageOf(running, `filter=id:eq:${removed}`);
    expect(deletedPage.totalItems).toBe(1);
    const repeated = await sendWallet(running, "DELETE", removed);
    expect(repeated.status, running.output()).toBe(404);
    expect(await repeated.json()).toEqual({ code: 404, message: "Wallet was not found.", fields: [] });

    expect(await pageOf(running, query)).toEqual({
      items: [{ id: kept, balance: 8101.5 }],
      page: 0,
      size: 20,
      totalItems: 1,
      totalPages: 1,
    });

    const restored = await fetch(`${running.baseUrl}/wallets/${removed}/restore`, { method: "POST" });
    expect(restored.status, running.output()).toBe(204);
    await expect(restored.text()).resolves.toBe("");
    await expect((await fetch(`${running.baseUrl}/wallets/${removed}`)).json()).resolves.toEqual({ id: removed, balance: 8102.5 });
    expect((await pageOf(running, query)).totalItems).toBe(2);
    expect((await deletedPageOf(running)).totalItems).toBe(0);
  }, 30_000);

  it("rejects an unknown wallet, an invalid body and a malformed identifier on replace, update and delete", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const unknown = randomUUID();
    const notFound = { code: 404, message: "Wallet was not found.", fields: [] };

    for (const [method, body] of [["PUT", JSON.stringify({ balance: 1 })], ["PATCH", JSON.stringify({ balance: 1 })], ["DELETE", undefined]] as const) {
      const response = await sendWallet(running, method, unknown, body);
      expect(response.status, `${method}\n${running.output()}`).toBe(404);
      expect(await response.json(), method).toEqual(notFound);
    }

    const existing = randomUUID();
    const created = await postWallet(running, JSON.stringify({ id: existing, balance: 8201.5 }));
    expect(created.status, running.output()).toBe(201);
    await created.text();

    const missing = await sendWallet(running, "PUT", existing, "{}");
    expect(missing.status, running.output()).toBe(400);
    expect(((await missing.json()) as ErrorBody).fields).toEqual([{ name: "balance", message: "Balance is required." }]);

    const mistyped = await sendWallet(running, "PUT", existing, JSON.stringify({ balance: "12" }));
    expect(mistyped.status, running.output()).toBe(400);
    const mistypedText = await mistyped.text();
    expect((JSON.parse(mistypedText) as ErrorBody).fields).toEqual([{ name: "balance", message: "Invalid value." }]);
    expect(mistypedText).not.toContain("\"12\"");

    for (const method of ["PUT", "PATCH", "DELETE"] as const) {
      const response = await sendWallet(running, method, "not-a-uuid", method === "DELETE" ? undefined : JSON.stringify({ balance: 1 }));
      expect(response.status, `${method}\n${running.output()}`).toBe(400);
      const text = await response.text();
      expect((JSON.parse(text) as ErrorBody).fields, method).toEqual([{ name: "id", message: "Invalid value." }]);
      expect(text, method).not.toContain("not-a-uuid");
    }

    const portuguese = await sendWallet(running, "PUT", unknown, JSON.stringify({ balance: 1 }), "pt-BR");
    expect(portuguese.status, running.output()).toBe(404);
    expect(portuguese.headers.get("content-language")).toBe("pt-BR");
    expect(await portuguese.json()).toEqual({ code: 404, message: "Recurso Wallet não encontrado.", fields: [] });

    const stored = await fetch(`${running.baseUrl}/wallets/${existing}`);
    expect(await stored.json()).toEqual({ id: existing, balance: 8201.5 });
  }, 30_000);

  it("answers a duplicate identifier with the conflict contract, the conflicting fields and no value", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const body = JSON.stringify({ id: randomUUID(), balance: 10 });

    const first = await postWallet(running, body);
    expect(first.status, running.output()).toBe(201);
    await first.text();

    // The repeated body repeats the identifier and the unique balance, so both are reported, by name only.
    const duplicate = await postWallet(running, body);
    expect(duplicate.status, running.output()).toBe(409);
    expect(await duplicate.json()).toEqual({
      code: 409,
      message: "Wallet already exists.",
      fields: [
        { name: "id", message: "Value is already in use." },
        { name: "balance", message: "Value is already in use." },
      ],
    });
  }, 30_000);

  it("rejects a balance another wallet holds on create, replace and partial update, and keeps a wallet's own", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const [holder, other, rejected, reused] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const conflict = {
      code: 409,
      message: "Wallet already exists.",
      fields: [{ name: "balance", message: "Value is already in use." }],
    };
    for (const [id, balance] of [[holder, 9001.5], [other, 9002.5]] as const) {
      const created = await postWallet(running, JSON.stringify({ id, balance }));
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }

    const repeated = await postWallet(running, JSON.stringify({ id: rejected, balance: 9001.50 }));
    expect(repeated.status, running.output()).toBe(409);
    const repeatedText = await repeated.text();
    expect(JSON.parse(repeatedText)).toEqual(conflict);
    expect(repeatedText).not.toContain("9001");
    expect((await fetch(`${running.baseUrl}/wallets/${rejected}`)).status, running.output()).toBe(404);

    for (const method of ["PUT", "PATCH"] as const) {
      const response = await sendWallet(running, method, other, JSON.stringify({ balance: 9001.5 }));
      expect(response.status, `${method}\n${running.output()}`).toBe(409);
      expect(await response.json(), method).toEqual(conflict);
    }
    expect(await (await fetch(`${running.baseUrl}/wallets/${other}`)).json()).toEqual({ id: other, balance: 9002.5 });

    // Keeping its own balance is not a conflict, and an unknown wallet is a 404 before any conflict.
    for (const method of ["PUT", "PATCH"] as const) {
      const response = await sendWallet(running, method, holder, JSON.stringify({ balance: 9001.5 }));
      expect(response.status, `${method} own\n${running.output()}`).toBe(200);
      expect(await response.json(), method).toEqual({ id: holder, balance: 9001.5 });
    }
    const unknown = await sendWallet(running, "PUT", randomUUID(), JSON.stringify({ balance: 9001.5 }));
    expect(unknown.status, running.output()).toBe(404);
    await unknown.text();

    // Soft delete retains the tombstone but releases the active business value.
    expect((await sendWallet(running, "DELETE", holder)).status, running.output()).toBe(204);
    const taken = await postWallet(running, JSON.stringify({ id: reused, balance: 9001.5 }));
    expect(taken.status, running.output()).toBe(201);
    await taken.text();
  }, 30_000);

  it("pages the wallets in creation order inside the documented envelope", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const [first, second] = await createPair(running);
    const firstItem = { id: first, balance: FIRST_BALANCE };
    const secondItem = { id: second, balance: SECOND_BALANCE };

    const all = await getPage(running, PAIR_FILTER);
    expect(all.status, running.output()).toBe(200);
    const body = JSON.parse(all.text) as PageBody;
    expect(Object.keys(body)).toEqual(["items", "page", "size", "totalItems", "totalPages"]);
    expect(body).toEqual({ items: [firstItem, secondItem], page: 0, size: 20, totalItems: 2, totalPages: 1 });
    expect((await getPage(running, PAIR_FILTER)).text).toBe(all.text);

    expect(await pageOf(running, `${PAIR_FILTER}&page=0&size=1`)).toEqual({ items: [firstItem], page: 0, size: 1, totalItems: 2, totalPages: 2 });
    expect(await pageOf(running, `${PAIR_FILTER}&page=1&size=1`)).toEqual({ items: [secondItem], page: 1, size: 1, totalItems: 2, totalPages: 2 });
    expect(await pageOf(running, `${PAIR_FILTER}&page=2&size=1`)).toEqual({ items: [], page: 2, size: 1, totalItems: 2, totalPages: 2 });
  }, 30_000);

  it("sorts the wallets by balance and identifier and composes with filtering and paging", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    // The balance is unique (ADR-114), so no two wallets tie on it; the creation order is told apart by the identifier sort.
    const [low, high, middle] = [randomUUID(), randomUUID(), randomUUID()];
    for (const [id, balance] of [[low, 7101.25], [high, 7103.5], [middle, 7102.5]] as const) {
      const created = await postWallet(running, JSON.stringify({ id, balance }));
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }
    const scope = "filter=balance:in:7101.25,7102.5,7103.5";
    const idsOf = async (query: string): Promise<readonly string[]> =>
      (await pageOf(running, `${scope}&${query}`)).items.map((item) => item.id);

    expect(await idsOf("")).toEqual([low, high, middle]);
    expect(await idsOf("sort=balance:asc")).toEqual([low, middle, high]);
    expect(await idsOf("sort=balance:desc")).toEqual([high, middle, low]);
    expect(await idsOf("sort=balance:desc&sort=id:asc")).toEqual([high, middle, low]);
    expect(await idsOf("sort=id:asc")).toEqual([low, high, middle].sort());
    expect(await idsOf("sort=balance:asc&sort=balance:desc")).toEqual([low, middle, high]);
    expect(await idsOf(`sort=id:asc&filter=id:in:${low},${high}`)).toEqual([low, high].sort());

    const second = await pageOf(running, `${scope}&sort=balance:desc&page=1&size=2`);
    expect(second).toEqual({ items: [{ id: low, balance: 7101.25 }], page: 1, size: 2, totalItems: 3, totalPages: 2 });
    const unsorted = await pageOf(running, scope);
    const sorted = await pageOf(running, `${scope}&sort=balance:desc`);
    expect([sorted.totalItems, sorted.totalPages]).toEqual([unsorted.totalItems, unsorted.totalPages]);
  }, 30_000);

  it("rejects an invalid sort with the field it concerns, never echoes the value and answers in the requested language", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const cases: readonly (readonly [string, string, string, string])[] = [
      ["sort=balance", "sort[0]", "Sort format is invalid.", "balance"],
      ["sort=", "sort[0]", "Sort format is invalid.", "="],
      ["sort=balance:asc:rejected-value", "sort[0]", "Sort format is invalid.", "rejected-value"],
      ["sort=rejected-field:asc", "sort[0]", "Unsupported sort field.", "rejected-field"],
      ["sort=Balance:asc", "sort[0]", "Unsupported sort field.", "Balance"],
      ["sort=balance:rejected-direction", "sort[0]", "Unsupported sort direction.", "rejected-direction"],
      ["sort=balance:ASC", "sort[0]", "Unsupported sort direction.", "ASC"],
      ["sort=balance:asc&sort=rejected-field:desc", "sort[1]", "Unsupported sort field.", "rejected-field"],
    ];

    for (const [query, name, message, echo] of cases) {
      const { status, text } = await getPage(running, query);
      expect(status, `${query}\n${running.output()}`).toBe(400);
      expect(JSON.parse(text) as ErrorBody, query).toEqual({
        code: 400,
        message: "Invalid request.",
        fields: [{ name, message }],
      });
      expect(text, query).not.toContain(echo);
    }

    const together = await getPage(running, "page=abc&filter=rejected-value&sort=rejected-value");
    expect((JSON.parse(together.text) as ErrorBody).fields).toEqual([
      { name: "page", message: "Invalid value." },
      { name: "filter[0]", message: "Filter format is invalid." },
      { name: "sort[0]", message: "Sort format is invalid." },
    ]);

    const portuguese = await fetch(`${running.baseUrl}/wallets?sort=rejected-field:asc`, { headers: { "accept-language": "pt-BR" } });
    expect(portuguese.status, running.output()).toBe(400);
    expect(portuguese.headers.get("content-language")).toBe("pt-BR");
    expect((await portuguese.json()) as ErrorBody).toEqual({
      code: 400,
      message: "Requisição inválida.",
      fields: [{ name: "sort[0]", message: "Campo de ordenação não suportado." }],
    });
  }, 30_000);

  it("filters the wallets by identifier, balance range, membership, presence and inequality", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const [first, second] = await createPair(running);
    const idsOf = async (query: string): Promise<readonly string[]> =>
      (await pageOf(running, query)).items.map((item) => item.id);

    expect(await idsOf(`filter=id:eq:${first}`)).toEqual([first]);
    expect(await idsOf(`filter=balance:gte:${FIRST_BALANCE}&filter=balance:lt:${SECOND_BALANCE}`)).toEqual([first]);
    expect(await idsOf(`filter=balance:eq:7001.250`)).toEqual([first]);
    expect(await idsOf(PAIR_FILTER)).toEqual([first, second]);
    expect(await idsOf(`${PAIR_FILTER}&filter=id:ne:${first}`)).toEqual([second]);
    expect(await pageOf(running, "filter=balance:isnull")).toEqual({ items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 });
  }, 30_000);

  it("rejects an invalid page, size or filter with the field it concerns and never echoes the value", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const unlisted = randomUUID();
    const cases: readonly (readonly [string, string, string, string])[] = [
      ["page=-1", "page", "Page index must be greater than or equal to zero.", "-1"],
      ["page=abc", "page", "Invalid value.", "abc"],
      ["size=0", "size", "Page size must be greater than zero.", "=0"],
      ["size=101", "size", "Page size must be less than or equal to 100.", "101"],
      ["filter=rejected-value", "filter[0]", "Filter format is invalid.", "rejected-value"],
      ["filter=nope:eq:1", "filter[0]", "Unsupported filter field.", "nope"],
      [`filter=id:gt:${unlisted}`, "filter[0]", "Filter operator is not allowed for this field.", unlisted],
      ["filter=balance:gt:rejected-value", "filter[0]", "Filter value is invalid.", "rejected-value"],
    ];

    for (const [query, name, message, echo] of cases) {
      const { status, text } = await getPage(running, query);
      expect(status, `${query}\n${running.output()}`).toBe(400);
      expect(JSON.parse(text) as ErrorBody, query).toEqual({
        code: 400,
        message: "Invalid request.",
        fields: [{ name, message }],
      });
      expect(text, query).not.toContain(echo);
    }
  }, 30_000);

  it("answers in Brazilian Portuguese, with the language header, to a client that asks for it", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;
    const portuguese = { "accept-language": "pt-BR" };

    const empty = await postWallet(running, "{}", "pt-BR");
    expect(empty.status, running.output()).toBe(400);
    expect(empty.headers.get("content-language")).toBe("pt-BR");
    expect((await empty.json()) as ErrorBody).toEqual({
      code: 400,
      message: "Requisição inválida.",
      fields: [
        { name: "id", message: "Identificador é obrigatório." },
        { name: "balance", message: "O campo Balance é obrigatório." },
      ],
    });

    const missing = await fetch(`${running.baseUrl}/wallets/${randomUUID()}`, { headers: portuguese });
    expect(missing.status, running.output()).toBe(404);
    expect(missing.headers.get("content-language")).toBe("pt-BR");
    expect(await missing.json()).toEqual({ code: 404, message: "Recurso Wallet não encontrado.", fields: [] });

    const rejectedRoute = await fetch(`${running.baseUrl}/wallets/not-a-uuid`, { headers: portuguese });
    expect(rejectedRoute.status, running.output()).toBe(400);
    expect(((await rejectedRoute.json()) as ErrorBody).fields).toEqual([{ name: "id", message: "Valor inválido." }]);

    for (const [query, name, message] of [
      ["page=-1", "page", "O índice da página deve ser maior ou igual a zero."],
      ["size=0", "size", "O tamanho da página deve ser maior que zero."],
      ["size=101", "size", "O tamanho da página deve ser menor ou igual a 100."],
      ["filter=rejected-value", "filter[0]", "O formato do filtro é inválido."],
    ] as const) {
      const response = await fetch(`${running.baseUrl}/wallets?${query}`, { headers: portuguese });
      expect(response.status, `${query}\n${running.output()}`).toBe(400);
      expect(response.headers.get("content-language"), query).toBe("pt-BR");
      expect((await response.json()) as ErrorBody, query).toEqual({
        code: 400,
        message: "Requisição inválida.",
        fields: [{ name, message }],
      });
    }
  }, 30_000);

  it("picks the supported language by quality, answers a conflict in it and collapses a regional tag", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    const weighted = await fetch(`${running.baseUrl}/wallets/${randomUUID()}`, { headers: { "accept-language": "de;q=1.0, pt;q=0.1" } });
    expect(weighted.status, running.output()).toBe(404);
    expect(weighted.headers.get("content-language")).toBe("pt-BR");
    expect(await weighted.json()).toEqual({ code: 404, message: "Recurso Wallet não encontrado.", fields: [] });

    const regional = await fetch(`${running.baseUrl}/wallets/${randomUUID()}`, { headers: { "accept-language": "pt-PT" } });
    expect(regional.headers.get("content-language")).toBe("pt-BR");
    await regional.text();

    const body = JSON.stringify({ id: randomUUID(), balance: 11 });
    const first = await postWallet(running, body);
    expect(first.status, running.output()).toBe(201);
    await first.text();

    const duplicate = await postWallet(running, body, "pt");
    expect(duplicate.status, running.output()).toBe(409);
    expect(duplicate.headers.get("content-language")).toBe("pt-BR");
    expect(await duplicate.json()).toEqual({
      code: 409,
      message: "Recurso Wallet já existe.",
      fields: [
        { name: "id", message: "O valor já está em uso." },
        { name: "balance", message: "O valor já está em uso." },
      ],
    });
  }, 30_000);

  it("falls back to English for an unsupported, malformed or absent language and never echoes the tag", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    for (const acceptLanguage of ["fr-FR", "xx-SECRET", "pt;q=high", "pt;q=0", "*", undefined]) {
      const response = await fetch(`${running.baseUrl}/wallets/${randomUUID()}`, {
        headers: acceptLanguage === undefined ? {} : { "accept-language": acceptLanguage },
      });
      const text = await response.text();
      expect(response.status, `${String(acceptLanguage)}\n${running.output()}`).toBe(404);
      expect(response.headers.get("content-language"), String(acceptLanguage)).toBe("en");
      expect(JSON.parse(text), String(acceptLanguage)).toEqual({ code: 404, message: "Wallet was not found.", fields: [] });
      expect(text).not.toContain("SECRET");
      expect(response.headers.get("vary")).toBeNull();
    }
  }, 30_000);

  it("serves the OpenAPI document of every generated operation", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    const response = await fetch(`${running.baseUrl}/openapi/v1.json`);
    expect(response.status, running.output()).toBe(404);
    await response.text();

    const developmentPort = await reserveEphemeralPort();
    developmentServer = spawnGeneratedDotNetServer(bootstrapAssembly, join(projectRoot as string, bootstrapDirectory), developmentPort, {
      environment: "Development",
    });
    await awaitServerReadiness(developmentServer);

    const developmentResponse = await fetch(`${developmentServer.baseUrl}/openapi/v1.json`);
    expect(developmentResponse.status, developmentServer.output()).toBe(200);
    const document = (await developmentResponse.json()) as {
      readonly openapi: string;
      readonly paths: Record<string, Record<string, {
        readonly operationId: string;
        readonly parameters?: readonly { readonly name: string; readonly in: string; readonly schema: unknown }[];
      }>>;
    };

    expect(document.openapi).toBe("3.1.1");
    expect(Object.keys(document.paths).sort()).toEqual([
      "/wallets",
      "/wallets/deleted",
      "/wallets/deleted/{id}",
      "/wallets/{id}",
      "/wallets/{id}/restore",
    ]);
    expect(document.paths["/wallets"]?.["post"]?.operationId).toBe("CreateWallet");
    expect(document.paths["/wallets/{id}"]?.["get"]?.operationId).toBe("GetWalletById");
    expect(document.paths["/wallets"]?.["get"]?.operationId).toBe("GetWalletPage");
    expect(document.paths["/wallets/deleted"]?.["get"]?.operationId).toBe("GetDeletedWalletPage");
    expect(document.paths["/wallets/deleted/{id}"]?.["get"]?.operationId).toBe("GetDeletedWalletById");
    expect(document.paths["/wallets/{id}/restore"]?.["post"]?.operationId).toBe("RestoreWallet");
    expect(document.paths["/wallets/{id}"]?.["put"]?.operationId).toBe("UpdateWallet");
    expect(document.paths["/wallets/{id}"]?.["patch"]?.operationId).toBe("PatchWallet");
    expect(document.paths["/wallets/{id}"]?.["delete"]?.operationId).toBe("DeleteWallet");
    // page and size are bound as text and parsed by hand (ADR-107), so the document says string.
    expect(document.paths["/wallets"]?.["get"]?.parameters).toEqual([
      { name: "page", in: "query", schema: { type: "string" } },
      { name: "size", in: "query", schema: { type: "string" } },
      { name: "filter", in: "query", schema: { type: "array", items: { type: "string" } } },
      { name: "sort", in: "query", schema: { type: "array", items: { type: "string" } } },
    ]);
  }, 30_000);

  it("keeps CORS closed by default, allows exact origins, supports the lone wildcard and rejects a mixed list", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const root = projectRoot as string;
    const directory = join(root, bootstrapDirectory);
    const origin = "https://client.example";
    const configuredPort = await reserveEphemeralPort();
    const configured = spawnGeneratedDotNetServer(bootstrapAssembly, directory, configuredPort, {
      variables: { Cors__AllowedOrigins__0: origin },
    });

    try {
      await awaitServerReadiness(configured);
      const allowed = await fetch(`${configured.baseUrl}/wallets`, {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
      });
      expect(allowed.status, configured.output()).toBe(204);
      expect(allowed.headers.get("access-control-allow-origin")).toBe(origin);
      expect(allowed.headers.get("access-control-allow-credentials")).toBeNull();

      const rejected = await fetch(`${configured.baseUrl}/wallets`, {
        method: "OPTIONS",
        headers: { Origin: "https://other.example", "Access-Control-Request-Method": "GET" },
      });
      expect(rejected.headers.get("access-control-allow-origin")).toBeNull();
    } finally {
      await stopGeneratedNodeServer(configured);
    }

    const wildcardPort = await reserveEphemeralPort();
    const wildcard = spawnGeneratedDotNetServer(bootstrapAssembly, directory, wildcardPort, {
      variables: { Cors__AllowedOrigins__0: "*" },
    });
    try {
      await awaitServerReadiness(wildcard);
      const response = await fetch(`${wildcard.baseUrl}/wallets`, {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
      });
      expect(response.status, wildcard.output()).toBe(204);
      expect(response.headers.get("access-control-allow-origin")).toBe("*");
      expect(response.headers.get("access-control-allow-credentials")).toBeNull();
    } finally {
      await stopGeneratedNodeServer(wildcard);
    }

    const mixedPort = await reserveEphemeralPort();
    const mixed = spawnGeneratedDotNetServer(bootstrapAssembly, directory, mixedPort, {
      variables: {
        Cors__AllowedOrigins__0: "*",
        Cors__AllowedOrigins__1: origin,
      },
    });
    try {
      await expect(awaitServerReadiness(mixed, { timeoutMs: 10_000 })).rejects.toThrow(
        "Cors:AllowedOrigins cannot combine '*' with explicit origins.",
      );
    } finally {
      await stopGeneratedNodeServer(mixed);
    }
  }, 60_000);

  it("serves the liveness and readiness probes", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = server as GeneratedServer;

    for (const path of ["/health-check/live", "/health-check/ready"]) {
      const response = await fetch(`${running.baseUrl}${path}`);
      expect(response.status, `${path}\n${running.output()}`).toBe(200);
      expect(response.headers.get("content-type"), path).toMatch(/^text\/plain/);
      expect(await response.text(), path).toBe("Healthy");
    }

    // Only the two probe paths exist; the bare prefix does not.
    const bare = await fetch(`${running.baseUrl}/health-check`);
    expect(bare.status, running.output()).toBe(404);
    await bare.text();
  }, 30_000);
});

/**
 * The same gate over the composite-unique-service example (ADR-114): a second generated
 * project, built, tested and started, whose Product declares a unique group of balance and
 * externalId. It proves the group over HTTP; the attribute-level checks are the wallet's.
 */
describe(".NET generated project smoke test, composite unique group", () => {
  let compositeRoot: string | undefined;
  let compositeServer: GeneratedServer | undefined;

  beforeAll(async () => {
    if (skipReason !== undefined) return;

    compositeRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-generated-composite-"));
    await execFileAsync(
      process.execPath,
      [cliEntryPoint, "generate", compositeModelPath, "--profile", profileId, "--output", compositeRoot],
      { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
    );

    if (!await prepare(compositeRoot, compositeSolutionFile, COMPOSITE_TEST_COUNT)) return;

    const port = await reserveEphemeralPort();
    const directory = join(compositeRoot, bootstrapDirectory);
    compositeServer = spawnGeneratedDotNetServer(`${compositeRootNamespace}.Bootstrap.dll`, directory, port);
    await awaitServerReadiness(compositeServer);
  }, 1_320_000);

  afterAll(async () => {
    await stopGeneratedNodeServer(compositeServer);
    await removeGeneratedProject(compositeRoot);
  }, 120_000);

  async function send(
    running: GeneratedServer,
    method: "POST" | "PUT" | "PATCH",
    path: string,
    body: Record<string, unknown>,
    acceptLanguage?: string,
  ): Promise<Response> {
    return await fetch(`${running.baseUrl}${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        ...(acceptLanguage === undefined ? {} : { "accept-language": acceptLanguage }),
      },
      body: JSON.stringify(body),
    });
  }

  it("rejects a repeated group on create, replace and partial update, accepts a partial match and keeps its own values", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = compositeServer as GeneratedServer;
    const [holder, sameBalance, sameCode, rejected] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const conflict = {
      code: 409,
      message: "Product already exists.",
      fields: [
        { name: "balance", message: "Value is already in use." },
        { name: "externalId", message: "Value is already in use." },
      ],
    };

    // Repeating one member of the group is not a conflict: both members must repeat.
    for (const body of [
      { id: holder, balance: 10.5, externalId: "ext-a" },
      { id: sameBalance, balance: 10.5, externalId: "ext-b" },
      { id: sameCode, balance: 20, externalId: "ext-a" },
    ]) {
      const created = await send(running, "POST", "/products", body);
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }

    const repeated = await send(running, "POST", "/products", { id: rejected, balance: 10.50, externalId: "ext-a" });
    expect(repeated.status, running.output()).toBe(409);
    const repeatedText = await repeated.text();
    expect(JSON.parse(repeatedText)).toEqual(conflict);
    expect(repeatedText).not.toContain("ext-a");
    expect(repeatedText).not.toContain("10.5");
    expect((await fetch(`${running.baseUrl}/products/${rejected}`)).status, running.output()).toBe(404);

    const replaced = await send(running, "PUT", `/products/${sameBalance}`, { balance: 10.5, externalId: "ext-a" });
    expect(replaced.status, running.output()).toBe(409);
    expect(await replaced.json()).toEqual(conflict);
    const patched = await send(running, "PATCH", `/products/${sameCode}`, { balance: 10.5 });
    expect(patched.status, running.output()).toBe(409);
    expect(await patched.json()).toEqual(conflict);

    // Its own values, and a change that no other product holds, are accepted.
    const own = await send(running, "PUT", `/products/${sameBalance}`, { balance: 10.5, externalId: "ext-b" });
    expect(own.status, running.output()).toBe(200);
    await own.text();
    const changed = await send(running, "PATCH", `/products/${sameCode}`, { externalId: "ext-c" });
    expect(changed.status, running.output()).toBe(200);
    expect(await changed.json()).toEqual({ id: sameCode, balance: 20, externalId: "ext-c" });

    const localized = await send(running, "POST", "/products", { id: rejected, balance: 10.5, externalId: "ext-a" }, "pt-BR");
    expect(localized.status, running.output()).toBe(409);
    expect(localized.headers.get("content-language")).toBe("pt-BR");
    expect(await localized.json()).toEqual({
      code: 409,
      message: "Recurso Product já existe.",
      fields: [
        { name: "balance", message: "O valor já está em uso." },
        { name: "externalId", message: "O valor já está em uso." },
      ],
    });
  }, 30_000);

  it("keeps creation order for products that tie on a balance that is not unique on its own", async ({ skip }) => {
    if (skipReason !== undefined) { skip(skipReason); return; }
    const running = compositeServer as GeneratedServer;
    const [first, second, third] = [randomUUID(), randomUUID(), randomUUID()];
    for (const [id, balance, externalId] of [[first, 30, "tie-a"], [second, 30, "tie-b"], [third, 31, "tie-c"]] as const) {
      const created = await send(running, "POST", "/products", { id, balance, externalId });
      expect(created.status, running.output()).toBe(201);
      await created.text();
    }
    const scope = `filter=id:in:${first},${second},${third}`;
    const idsOf = async (query: string): Promise<readonly string[]> => {
      const response = await fetch(`${running.baseUrl}/products?${scope}&${query}`);
      expect(response.status, running.output()).toBe(200);

      return ((await response.json()) as { readonly items: readonly { readonly id: string }[] }).items.map((item) => item.id);
    };

    expect(await idsOf("sort=balance:asc")).toEqual([first, second, third]);
    expect(await idsOf("sort=balance:desc")).toEqual([third, first, second]);
  }, 30_000);
});

/**
 * The relationship contract (ADR-134, ADR-135): its HTTP behaviour is asserted by the generated tests this
 * gate runs, and once more on the started application of the example.
 */
describe(".NET generated project smoke test, relationships", () => {
  async function send(
    running: GeneratedServer,
    method: "GET" | "POST" | "DELETE",
    path: string,
    body?: Record<string, unknown>,
    acceptLanguage = "en",
  ): Promise<{ readonly status: number; readonly body: unknown }> {
    const response = await fetch(`${running.baseUrl}${path}`, {
      method,
      headers: {
        "accept-language": acceptLanguage,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();

    return { status: response.status, body: text === "" ? undefined : JSON.parse(text) as unknown };
  }

  it.for(RELATIONSHIP_TEST_COUNTS)("builds without warnings and passes every generated test with %s", async ([persistence, tests, skips], { skip }) => {
    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-generated-relationships-"));

    try {
      await execFileAsync(
        process.execPath,
        [cliEntryPoint, "generate", relationshipModelPath, "--profile", profileId, "--option", `persistence=${persistence}`, "--output", root],
        { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
      );
      if (!await prepare(root, relationshipSolutionFile, tests, skips)) skip(skipReason);
    } finally {
      await removeGeneratedProject(root);
    }
  }, 1_320_000);

  it.for(SHADOWING_TEST_COUNTS)("builds and passes every generated test under a root named like the first words of qualified names, with %s", async ([persistence, tests, skips], { skip }) => {
    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-generated-names-"));

    try {
      const model = join(root, "names-model.yaml");
      const generated = join(root, "generated");
      const example = await readFile(join(repoRoot, exampleModelPath), "utf8");
      const renamed = example.replace(/^( +namespace: ).*$/m, `$1${SHADOWING_NAMESPACE}`);
      expect(renamed).toContain(`namespace: ${SHADOWING_NAMESPACE}\n`);
      await writeFile(model, renamed);
      await mkdir(generated);
      await execFileAsync(
        process.execPath,
        [cliEntryPoint, "generate", model, "--profile", profileId, "--option", `persistence=${persistence}`, "--output", generated],
        { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
      );
      if (!await prepare(generated, "customer-order-service.slnx", tests, skips)) skip(skipReason);
    } finally {
      await removeGeneratedProject(root);
    }
  }, 1_320_000);

  it("builds the example, passes every generated test and keeps an active customer for every active order over HTTP", async ({ skip }) => {
    const root = await mkdtemp(join(tmpdir(), "ccg-dotnet-generated-example-"));
    let running: GeneratedServer | undefined;

    try {
      await execFileAsync(
        process.execPath,
        [cliEntryPoint, "generate", exampleModelPath, "--profile", profileId, "--output", root],
        { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 },
      );
      if (!await prepare(root, "customer-order-service.slnx", EXAMPLE_TEST_COUNT)) skip(skipReason);

      const port = await reserveEphemeralPort();
      running = spawnGeneratedDotNetServer(`${exampleRootNamespace}.Bootstrap.dll`, join(root, bootstrapDirectory), port);
      await awaitServerReadiness(running);

      const [customerId, orderId, missingId] = [randomUUID(), randomUUID(), randomUUID()];
      const customer = { id: customerId, name: "Ana", email: "ana@example.com" };
      const order = { id: orderId, total: 10.5, status: "new" };

      expect(await send(running, "POST", "/orders", { ...order, customerId: missingId }))
        .toEqual({ status: 404, body: { code: 404, message: "Customer was not found.", fields: [] } });
      expect(await send(running, "POST", "/orders", { ...order, customerId: missingId }, "pt-BR"))
        .toEqual({ status: 404, body: { code: 404, message: "Recurso Customer não encontrado.", fields: [] } });
      expect(await send(running, "POST", "/orders", order)).toEqual({
        status: 400,
        body: { code: 400, message: "Invalid request.", fields: [{ name: "customerId", message: "customerId is required." }] },
      });

      expect(await send(running, "POST", "/customers", customer)).toEqual({ status: 201, body: customer });
      expect(await send(running, "POST", "/orders", { ...order, customerId })).toEqual({ status: 201, body: { ...order, customerId } });
      expect(await send(running, "GET", `/customers/${customerId}/orders`)).toEqual({
        status: 200,
        body: { items: [{ ...order, customerId }], page: 0, size: 20, totalItems: 1, totalPages: 1 },
      });
      expect((await send(running, "GET", `/customers/${missingId}/orders`)).status).toBe(404);

      expect(await send(running, "DELETE", `/customers/${customerId}`))
        .toEqual({ status: 409, body: { code: 409, message: "Customer has active orders.", fields: [] } });
      expect(await send(running, "DELETE", `/orders/${orderId}`)).toEqual({ status: 204, body: undefined });
      expect(await send(running, "DELETE", `/customers/${customerId}`)).toEqual({ status: 204, body: undefined });
      expect(await send(running, "POST", `/orders/${orderId}/restore`)).toEqual({
        status: 409,
        body: { code: 409, message: "Order cannot be restored because its customer is deleted.", fields: [] },
      });
    } finally {
      await stopGeneratedNodeServer(running);
      await removeGeneratedProject(root);
    }
  }, 1_320_000);
});
