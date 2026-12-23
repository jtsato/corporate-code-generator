/**
 * Native build gate for the .NET Golden Path (ADR-101 D2, ADR-102, ADR-103, ADR-105).
 *
 * Every module selection that includes `build` is generated, restored, built and,
 * when it includes `core`, tested with the .NET SDK the generated `global.json`
 * pins, so the guarantee "a selection with `build` and a project-owning module
 * produces a solution that builds and passes its tests" is checked per selection,
 * the counterpart of the NestJS per-module gate. It also checks that nullable
 * warnings really are errors, that every primitive type compiles and passes its
 * generated tests, and that the adapter's implicit-using, test-framework and web
 * API type name lists still match what the SDK and the restored packages declare.
 *
 * Restore needs the NuGet feed (or a warm cache). Opt-in locally: an unreachable
 * feed (every restore error is NU1301) skips with a warning. CI sets
 * CODEGEN_REQUIRE_DOTNET_SMOKE=true so an absent SDK or feed fails instead.
 */
import { execFile } from "node:child_process";
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { EF_CORE_NAMESPACE, EF_CORE_TYPE_NAMES } from "../../packages/adapter-dotnet/src/naming/EfCoreTypeNames.js";
import { IMPLICIT_USING_TYPE_NAMES } from "../../packages/adapter-dotnet/src/naming/ImplicitUsingTypeNames.js";
import { TEST_FRAMEWORK_TYPE_NAMES } from "../../packages/adapter-dotnet/src/naming/TestFrameworkTypeNames.js";
import { WEB_API_TYPE_NAMES } from "../../packages/adapter-dotnet/src/naming/WebApiTypeNames.js";
import { DOTNET_WEB_SDK_IMPLICIT_USINGS } from "../../packages/adapter-dotnet/src/platform/DotNetPlatform.js";
import {
  acceptsNames,
  generateNames,
  IDENTIFIER,
  segmentCandidates,
  type DotNetPersistence,
  type NamedEntity,
  type NameModel,
} from "../support/DotNetNames.js";
import {
  codedDiagnostics,
  detectDotNet,
  dotnetSmokeRequired,
  dotnetSmokeTimeoutMs,
  isFeedUnavailable,
  parseTestSummary,
  runDotNet,
  unavailableMessage,
  type DotNetResult,
} from "./support/DotNetSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const profileId = "dotnet-clean-architecture";
const modelPath = "examples/wallet-service/model.yaml";
const solutionFile = "wallet-service.slnx";
const primitivesSolution = "primitives-service.slnx";
const rootNamespace = "Io.Github.Jtsato.Walletservice";
const coreAssembly = `src/main/Core/bin/Debug/net10.0/${rootNamespace}.Core.dll`;
const unitTestAssembly = `src/test/UnitTest.Core/bin/Debug/net10.0/${rootNamespace}.UnitTest.Core.dll`;
const infraPersistenceAssembly = `src/main/Infra.Persistence/bin/Debug/net10.0/${rootNamespace}.Infra.Persistence.dll`;
const integrationTestAssembly = `src/test/IntegrationTest.Infra.Persistence/bin/Debug/net10.0/${rootNamespace}.IntegrationTest.Infra.Persistence.dll`;
const webApiAssembly = `src/main/EntryPoint.WebApi/bin/Debug/net10.0/${rootNamespace}.EntryPoint.WebApi.dll`;
const webApiTestAssembly = `src/test/IntegrationTest.EntryPoint.WebApi/bin/Debug/net10.0/${rootNamespace}.IntegrationTest.EntryPoint.WebApi.dll`;
const bootstrapAssembly = `src/main/Bootstrap/bin/Debug/net10.0/${rootNamespace}.Bootstrap.dll`;
const bootstrapTestAssembly = `src/test/IntegrationTest.Bootstrap/bin/Debug/net10.0/${rootNamespace}.IntegrationTest.Bootstrap.dll`;
const unitTestAssets = "src/test/UnitTest.Core/obj/project.assets.json";
const bootstrapTestAssets = "src/test/IntegrationTest.Bootstrap/obj/project.assets.json";
const persistenceTestAssets = "src/test/IntegrationTest.Infra.Persistence/obj/project.assets.json";
const implicitUsingScript = join(repoRoot, "scripts", "dotnet", "list-implicit-using-type-names.cs");
const testFrameworkScript = join(repoRoot, "scripts", "dotnet", "list-test-framework-type-names.cs");
const webApiScript = join(repoRoot, "scripts", "dotnet", "list-web-api-type-names.cs");

/** The shared Core tests: PageRequest (5: three paging, the sort kept and copied, a null order rejected), PageResult (3) and ConflictException (3). */
const CORE_SHARED_TESTS = 11;

/** Per entity, the get-page use case tests of Core (8): the page and filter passed on, the defaults, an invalid page and size, an unsupported field, both together, a null query, the sort passed on in order and an unsupported sort field. */
const CORE_PAGE_TESTS_PER_ENTITY = 8;

type AttributeKind = "identifier" | "required" | "optional";
/** Name, primitive type, kind and, when present and true, the attribute is `unique`. */
type EntityAttributes = readonly (readonly [string, string, AttributeKind, boolean?])[];
/** The `uniqueGroups` of an entity, as attribute names. */
type UniqueGroups = readonly (readonly string[])[];

/** What the per-entity test counts depend on. */
interface EntityShape {
  readonly identifierType: string;
  readonly attributes: number;
  /** Identifier and required attributes: what a create or an update reports as missing. */
  readonly present: number;
  /** Attributes besides the identifier. */
  readonly mutable: number;
  readonly optional: number;
  /** Required attributes besides the identifier. */
  readonly requiredMutable: number;
  /** 1 when an attribute besides the identifier is not unique on its own: the equal-values sort test needs one. */
  readonly hasTie: number;
  /** Unique attributes besides the identifier, and groups. */
  readonly unique: number;
  readonly groups: number;
  /** Groups with a member that is not unique on its own: a partial match of one is accepted. */
  readonly partialGroups: number;
  /** 1 when a unique attribute is optional: an absent value is accepted twice. */
  readonly absentAttribute: number;
  /** 1 when a group has an optional member whose absence leaves nothing else to match. */
  readonly absentGroup: number;
  /** 1 when any check exists. */
  readonly checked: number;
}

function shapeOf(attributes: EntityAttributes, groups: UniqueGroups): EntityShape {
  const mutable = attributes.filter(([, , kind]) => kind !== "identifier");
  const identifier = attributes.find(([, , kind]) => kind === "identifier") as readonly string[];
  const unique = new Set(mutable.filter(([, , , flag]) => flag === true).map(([name]) => name));
  const optional = new Set(mutable.filter(([, , kind]) => kind === "optional").map(([name]) => name));
  // The generator drops the first optional member and asks whether the rest still matches a check.
  const absentGroup = groups.some((group) => {
    const absent = group.find((name) => optional.has(name));
    if (absent === undefined) return false;
    const rest = group.filter((name) => name !== absent);

    return !rest.some((name) => unique.has(name)) && !groups.some((other) => other.every((name) => rest.includes(name)));
  });

  return {
    identifierType: identifier[1] as string,
    attributes: attributes.length,
    present: attributes.filter(([, , kind]) => kind !== "optional").length,
    mutable: mutable.length,
    optional: mutable.filter(([, , kind]) => kind === "optional").length,
    requiredMutable: mutable.filter(([, , kind]) => kind === "required").length,
    hasTie: mutable.some(([name]) => !unique.has(name)) ? 1 : 0,
    unique: unique.size,
    groups: groups.length,
    partialGroups: groups.filter((group) => group.some((name) => !unique.has(name))).length,
    absentAttribute: [...unique].some((name) => optional.has(name)) ? 1 : 0,
    absentGroup: absentGroup ? 1 : 0,
    checked: unique.size + groups.length > 0 ? 1 : 0,
  };
}

/**
 * Per entity, the unit tests of Core: Create (1 and one per missing value), GetById
 * (3), the page (6), Update (the replacement, the unknown identifier and one per
 * missing value), Patch (the empty patch and the missing identifier; with a value
 * besides the identifier also the merge and the unknown identifier; one per such
 * value: cleared when optional, rejected when required), Delete (3), the deleted
 * by-id and deleted-page queries, and Restore (1).
 */
function coreTestsPerEntity(shape: EntityShape): number {
  const hasValue = shape.mutable > 0 ? 1 : 0;

  return (
    1 + shape.present + 3 + CORE_PAGE_TESTS_PER_ENTITY + (2 + shape.present) + (2 + 2 * hasValue + shape.mutable) + 3 + 3
  );
}

/** The shared infra-persistence tests: the in-memory filter (9) and the in-memory sort (7). */
const INFRA_PERSISTENCE_SHARED_TESTS = 9 + 7;

/**
 * Per entity, the integration tests of infra-persistence: Create (3: stores,
 * rejects a duplicate, stores nothing when canceled), GetById (3), GetPage (7:
 * insertion order, slicing, past the end, filtering before slicing, AND, an unknown
 * field, cancellation; 3 for the sort: before slicing, after filtering, an unknown
 * field; one when there is a value besides the identifier: equal values keep the
 * insertion order; one when a value is optional: an absent value sorts last),
 * Update (4), Delete (4), the deleted-by-id and deleted-page providers, and Restore (1). Equal values keep the insertion order only when an attribute is not
 * unique. Uniqueness adds one rejection per unique attribute and per group, one accepted partial
 * match per group with a member that is not unique, one accepted absent value per optional unique
 * attribute (first one) and per group whose optional member leaves nothing to match (first one),
 * and, when any check exists, three more: the entity's own values on update, another entity's
 * values on update and an unknown identifier that answers null before any conflict.
 */
function infraPersistenceTestsPerEntity(shape: EntityShape): number {
  const hasOptional = shape.optional > 0 ? 1 : 0;
  const uniqueness =
    shape.unique + shape.groups + shape.partialGroups + shape.absentAttribute + shape.absentGroup + 3 * shape.checked;

  return 6 + (7 + 3 + shape.hasTie + hasOptional) + 4 + 4 + 3 + uniqueness;
}

/** The shared Bootstrap tests: the OpenAPI document (1). */
const BOOTSTRAP_SHARED_TESTS = 1;

/** Per entity, the Bootstrap tests: the singleton registrations (1), the create-then-read round trip (1), the page after creating one (1), the sorted page (1), the replace-then-delete round trip (1), the repeated identifier (1) and, when a check exists, a repeated unique value (1). */
const BOOTSTRAP_TESTS_PER_ENTITY = 7;

/**
 * The shared web API tests: the exception handler (6: the 500 without details, three
 * localized ones and the 409 in both locales), the date time offset converter (3), the health endpoints
 * (2), the locale negotiation (18: 17 header rows and the hostile headers) and
 * the message catalog (5).
 */
const WEB_API_SHARED_TESTS = 4 + 2 + 3 + 2 + 18 + 5;

/**
 * Per entity, the web API tests: create (4: created with its location, missing
 * values, a value of the wrong type, malformed JSON), plus one for the missing
 * values in the localized texts, get-by-id (2: found, not found), plus one for the
 * localized not-found text and one for a malformed identifier when the identifier
 * is not a string, and get-page (9 fixed: the envelope, the defaults, the page and size, repeated
 * and `in` filters, an invalid page, a size above the maximum, a malformed filter,
 * an unsupported field, a disallowed operator; one equality filter per attribute;
 * one wrong-type value when the identifier is not a string; and one for a size
 * above the maximum in the localized texts; 6 more for the sort: repeated sorts in
 * request order, a malformed sort, an unsupported field, an unsupported direction,
 * the page, filter and sort failures in order, and an unsupported field in the
 * localized texts; one ascending sort per attribute), update (3: replaced, the path
 * identifier wins over the body one, unknown identifier; one for missing values
 * when a value is required, one for a wrong-typed value when there is a value, one
 * for a malformed identifier when it is not a string), patch (the empty patch; with
 * a value the merge and the unknown identifier; one for a cleared optional value;
 * one for a required value supplied as null; one for a malformed identifier) and
 * delete (2: deleted without a body, unknown identifier; one for a malformed
 * identifier).
 */
function webApiTestsPerEntity(shape: EntityShape): number {
  const nonString = shape.identifierType === "string" ? 0 : 1;
  const hasValue = shape.mutable > 0 ? 1 : 0;
  const hasOptional = shape.optional > 0 ? 1 : 0;
  const hasRequired = shape.requiredMutable > 0 ? 1 : 0;
  const original = 4 + 1 + 2 + 1 + nonString + 9 + shape.attributes + nonString + 1 + 6 + shape.attributes;
  const update = 3 + hasRequired + hasValue + nonString;
  const patch = 1 + 2 * hasValue + hasOptional + hasRequired + nonString;
  const remove = 2 + nonString;

  return original + update + patch + remove;
}

/** The per-entity totals of every module. */
function perEntityTests(attributes: EntityAttributes, groups: UniqueGroups = []): Readonly<Record<string, number>> {
  const shape = shapeOf(attributes, groups);

  return {
    core: coreTestsPerEntity(shape),
    "infra-persistence": infraPersistenceTestsPerEntity(shape),
    "web-api": webApiTestsPerEntity(shape),
    bootstrap: BOOTSTRAP_TESTS_PER_ENTITY + shape.checked,
  };
}

const WALLET_PER_ENTITY = perEntityTests([
  ["id", "uuid", "identifier"],
  ["balance", "decimal", "required", true],
]);

/** The tests of one module for the wallet example, which has one entity with a uuid identifier. */
const WALLET_TEST_COUNTS: Readonly<Record<string, number>> = {
  core: CORE_SHARED_TESTS + (WALLET_PER_ENTITY["core"] as number),
  "infra-persistence": INFRA_PERSISTENCE_SHARED_TESTS + (WALLET_PER_ENTITY["infra-persistence"] as number),
  "web-api": WEB_API_SHARED_TESTS + (WALLET_PER_ENTITY["web-api"] as number),
  bootstrap: BOOTSTRAP_SHARED_TESTS + (WALLET_PER_ENTITY["bootstrap"] as number),
};

/** The whole wallet profile with `persistence=efcore`, measured on a fresh generation. */
const WALLET_EFCORE_TEST_COUNT = 178;

/**
 * `build` owns no project; every other module of the profile owns one, and the
 * modules it requires are selected with it.
 */
const PROJECT_OWNING_MODULES: Readonly<Record<string, readonly string[]>> = {
  core: [],
  "infra-persistence": ["core"],
  "web-api": ["core"],
  bootstrap: ["core", "infra-persistence", "web-api"],
};

/**
 * One entity per way an attribute can be shaped: every primitive type required
 * and optional, a string identifier, and a non-uuid identifier with its own flag
 * left false. Sample also declares uniqueness (ADR-114): every attribute is unique
 * except `label`, `active` and `day`, which keeps both required and optional unique
 * values of every primitive type, and two groups, one of them with an optional
 * member. The expected test count is derived from it, not repeated.
 */
const PRIMITIVE_ENTITIES: readonly (readonly [string, EntityAttributes, UniqueGroups?])[] = [
  ["Sample", [
    ["id", "uuid", "identifier"],
    ["label", "string", "required"],
    ["note", "string", "optional", true],
    ["active", "boolean", "required"],
    ["flagged", "boolean", "optional", true],
    ["quantity", "int32", "required", true],
    ["limit", "int32", "optional", true],
    ["total", "int64", "required", true],
    ["cap", "int64", "optional", true],
    ["amount", "decimal", "required", true],
    ["discount", "decimal", "optional", true],
    ["reference", "uuid", "optional", true],
    ["day", "date", "required"],
    ["dueDay", "date", "optional", true],
    ["at", "datetime", "required", true],
    ["closedAt", "datetime", "optional", true],
  ], [["label", "day"], ["label", "note"]]],
  ["Ledger", [
    ["code", "string", "identifier"],
    ["amount", "int64", "optional"],
  ]],
  ["Counter", [
    ["number", "int64", "identifier"],
    ["day", "date", "required"],
  ]],
];
const PRIMITIVES_TEST_COUNT = PRIMITIVE_ENTITIES.reduce(
  (sum, [, attributes, groups]) =>
    sum + Object.values(perEntityTests(attributes, groups)).reduce((total, count) => total + count, 0),
  CORE_SHARED_TESTS + INFRA_PERSISTENCE_SHARED_TESTS + WEB_API_SHARED_TESTS + BOOTSTRAP_SHARED_TESTS,
);

/**
 * `build` alone, then `build` with every non-empty subset of the project-owning
 * modules, each closed over the modules it requires (the resolver selects them
 * too) and de-duplicated by the resulting set.
 */
function selections(): readonly (readonly string[])[] {
  const subsets: string[][] = [[]];
  for (const moduleId of Object.keys(PROJECT_OWNING_MODULES)) {
    subsets.push(...subsets.map((subset) => [...subset, moduleId]));
  }

  const unique = new Map<string, readonly string[]>();
  for (const subset of subsets) {
    const closed = new Set(subset);
    for (const moduleId of subset) {
      for (const required of PROJECT_OWNING_MODULES[moduleId] ?? []) closed.add(required);
    }
    const resolved = ["build", ...[...closed].sort()];
    unique.set(resolved.join(","), resolved);
  }

  return [...unique.values()];
}

function primitivesModel(): string {
  const entities = PRIMITIVE_ENTITIES.flatMap(([name, attributes, groups]) => [
    `  - name: ${name}`,
    "    attributes:",
    ...attributes.flatMap(([attribute, type, kind, unique]) => [
      `      - name: ${attribute}`,
      `        type: ${type}`,
      `        identifier: ${String(kind === "identifier")}`,
      // An identifier's own flag is deliberately left false for Counter: the profile treats it as required.
      `        required: ${String(kind === "required" || (kind === "identifier" && name !== "Counter"))}`,
      ...(unique === true ? ["        unique: true"] : []),
    ]),
    ...(groups === undefined ? [] : ["    uniqueGroups:", ...groups.map((group) => `      - [${group.join(", ")}]`)]),
  ]);

  return [
    'schemaVersion: "1.0"',
    "application:",
    "  name: primitives-service",
    "  namespace: io.github.jtsato.primitives",
    "entities:",
    ...entities,
    "",
  ].join("\n");
}

async function generate(
  moduleIds: readonly string[],
  outputRoot: string,
  model: string = modelPath,
  options: readonly string[] = [],
): Promise<void> {
  const args = [cliEntryPoint, "generate", model, "--profile", profileId, "--output", outputRoot, ...options];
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

function outputOf(result: DotNetResult): string {
  return `${result.stdout}\n${result.stderr}`;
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

/**
 * Restores the generated solution. Returns false after a warning when the feed is
 * unreachable and the smoke is not required; throws when it is required, and for
 * every restore failure that is not just an unreachable feed.
 */
async function restore(outputRoot: string, label: string, solution: string = solutionFile): Promise<boolean> {
  const restored = await runDotNet(outputRoot, ["restore", solution, "--disable-build-servers"]);

  if (isFeedUnavailable(restored)) {
    const message = unavailableMessage("the NuGet feed could not be reached", dotnetSmokeRequired());
    if (dotnetSmokeRequired()) throw new Error(`${message}\n${outputOf(restored)}`);
    console.warn(message);

    return false;
  }

  expect(restored.code, `${label} restore\n${outputOf(restored)}`).toBe(0);
  expect(codedDiagnostics(outputOf(restored)), `${label} restore`).toEqual([]);

  return true;
}

async function build(outputRoot: string, label: string, solution: string = solutionFile): Promise<void> {
  const built = await runDotNet(outputRoot, ["build", solution, "--no-restore", "--disable-build-servers", "-nologo"]);

  expect(built.code, `${label} build\n${outputOf(built)}`).toBe(0);
  expect(codedDiagnostics(outputOf(built)), `${label} build`).toEqual([]);
}

async function runTests(
  outputRoot: string,
  label: string,
  expectedTests: number,
  solution: string = solutionFile,
): Promise<void> {
  const tested = await runDotNet(outputRoot, [
    "test",
    "--solution",
    solution,
    "--no-build",
    "--no-ansi",
    "--minimum-expected-tests",
    String(expectedTests),
  ]);

  expect(tested.code, `${label} test\n${outputOf(tested)}`).toBe(0);
  expect(codedDiagnostics(outputOf(tested)), `${label} test`).toEqual([]);
  expect(parseTestSummary(tested.stdout), `${label} test summary\n${tested.stdout}`).toEqual({
    total: expectedTests,
    failed: 0,
    succeeded: expectedTests,
  });
}

/** The arguments of every `dotnet` command the generated workflow runs, in its order. */
async function workflowCommands(outputRoot: string): Promise<readonly (readonly string[])[]> {
  const workflow = parse(await readFile(join(outputRoot, ".github", "workflows", "dotnet-ci.yml"), "utf8")) as {
    readonly jobs: Readonly<Record<string, { readonly steps: readonly { readonly run?: string }[] }>>;
  };

  return Object.values(workflow.jobs)
    .flatMap(({ steps }) => steps)
    .flatMap(({ run }) => (run?.startsWith("dotnet ") === true ? [run.trim().split(/\s+/).slice(1)] : []));
}

/** Type names declared in `namespace` by the C# files a build generated under `obj`. */
async function generatedTypesIn(objDirectory: string, namespace: string): Promise<readonly string[]> {
  const entries = await readdir(objDirectory, { recursive: true, withFileTypes: true });
  const types: string[] = [];

  for (const entry of entries.filter((candidate) => candidate.isFile() && candidate.name.endsWith(".cs"))) {
    const source = await readFile(join(entry.parentPath, entry.name), "utf8");
    for (const block of source.split(/^namespace /m).slice(1)) {
      if (!new RegExp(`^${namespace.replaceAll(".", "\\.")}(\\s|;|$)`).test(block)) continue;
      for (const declaration of block.matchAll(/\b(?:class|struct|record|interface|enum)\s+(\w+)/g)) {
        types.push(declaration[1] as string);
      }
    }
  }

  return types.sort();
}

/** The namespaces a build's generated `GlobalUsings.g.cs` imports for every file of the project, in ordinal order. */
async function globalUsings(objDirectory: string): Promise<readonly string[]> {
  const entries = await readdir(objDirectory, { recursive: true, withFileTypes: true });
  const file = entries.find((entry) => entry.isFile() && entry.name.endsWith(".GlobalUsings.g.cs"));
  expect(file, `${objDirectory} has a GlobalUsings.g.cs`).toBeDefined();
  const source = await readFile(join((file as { parentPath: string }).parentPath, (file as { name: string }).name), "utf8");

  return [...source.matchAll(/^global using ([\w.]+);$/gm)].map((match) => match[1] as string).sort();
}

/** Every primitive type in the shapes that change what the generated code refers to. */
const NAME_ATTRIBUTES: NamedEntity["attributes"] = [
  IDENTIFIER,
  { name: "label", type: "string", required: true, unique: true },
  { name: "amount", type: "decimal", required: true },
  { name: "count", type: "int32" },
  { name: "big", type: "int64" },
  { name: "active", type: "boolean" },
  { name: "day", type: "date" },
  { name: "moment", type: "datetime" },
];

const NAME_ROOT = "io.probe";

/** Three entities; `related` adds two levels of relationships and an audited entity. */
function nameModel(related: boolean): NameModel {
  return {
    namespace: NAME_ROOT,
    entities: [
      { name: "Area", attributes: NAME_ATTRIBUTES },
      { name: "Client", audited: related, attributes: NAME_ATTRIBUTES, parents: related ? ["Area"] : [] },
      { name: "Sale", attributes: [{ ...IDENTIFIER, type: "string" }, { name: "amount", type: "decimal", required: true }], parents: related ? ["Client", "Area"] : [] },
    ],
  };
}

/** The projects whose code lives in a feature namespace, by the namespace of the project. */
const FEATURE_PROJECTS = [
  "Core", "Infra.Persistence", "EntryPoint.WebApi",
  "UnitTest.Core", "IntegrationTest.EntryPoint.WebApi", "IntegrationTest.Infra.Persistence",
];

/**
 * Builds one generated project in which every name the validator accepts exists as a
 * segment of the root namespace and as a feature. A name that takes a reference of
 * the generated code away fails the build, so no list of names has to be kept
 * (ADR-136). Returns the errors, or undefined when the feed is unreachable.
 */
async function buildWithEveryAcceptedName(related: boolean, persistence: DotNetPersistence): Promise<readonly string[] | undefined> {
  const model = nameModel(related);
  const files = await generateNames(model, persistence);
  const candidates = segmentCandidates(files);
  const roots = candidates.filter((name) => acceptsNames({ ...model, namespace: `${NAME_ROOT}.${name}` }));
  const features = candidates.filter((plural) =>
    acceptsNames({ ...model, entities: [...model.entities, { name: "Extra", plural, attributes: [IDENTIFIER] }] }));
  // Both lists hold most of the source, and a name known to conflict is not in them.
  expect(roots.length).toBeGreaterThan(1500);
  expect(features.length).toBeGreaterThan(1500);
  expect(roots).toEqual(expect.arrayContaining(["System", "Microsoft", "Io", "Core"]));
  expect(roots).not.toContain("Expression");
  expect(features).not.toContain("CreateAreaCommand");

  return withTemporaryRoot(async (outputRoot) => {
    for (const [path, content] of files) {
      await mkdir(dirname(join(outputRoot, path)), { recursive: true });
      await writeFile(join(outputRoot, path), content);
    }

    for (const project of [...files.keys()].filter((path) => path.endsWith(".csproj"))) {
      const owner = FEATURE_PROJECTS.find((name) => project.endsWith(`/${name}/${name}.csproj`));
      const namespaces = [
        ...roots.map((name) => `Io.Probe.${name}`),
        ...(owner === undefined ? [] : features.map((name) => `Io.Probe.${owner}.Domains.${name}`)),
      ];
      await writeFile(
        join(outputRoot, dirname(project), "AcceptedNames.cs"),
        namespaces.map((namespace) => `namespace ${namespace} { internal static class AcceptedName { } }\n`).join(""),
      );
    }

    // Only the compiler errors matter here: the declared names would break naming rules on purpose.
    const built = await runDotNet(outputRoot, [
      "build", "names.slnx", "--disable-build-servers", "-nologo", "-m:3", "-p:RunAnalyzers=false", "-p:TreatWarningsAsErrors=false",
    ], dotnetSmokeTimeoutMs, { UseSharedCompilation: "false" });
    if (isFeedUnavailable(built)) return undefined;
    const errors = [...new Set(outputOf(built).split(/\r?\n/).filter((line) => /: error /.test(line)).map((line) => line.trim()))];
    expect(built.code === 0, outputOf(built)).toBe(errors.length === 0);

    return errors;
  });
}

describe("dotnet solution build smoke test", () => {
  it("restores, builds and tests every selection that includes build", async ({ skip }) => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();
    expect(selections()).toEqual([
      ["build"],
      ["build", "core"],
      ["build", "core", "infra-persistence"],
      ["build", "core", "web-api"],
      ["build", "core", "infra-persistence", "web-api"],
      ["build", "bootstrap", "core", "infra-persistence", "web-api"],
    ]);

    for (const moduleIds of selections()) {
      await withTemporaryRoot(async (outputRoot) => {
        await generate(moduleIds, outputRoot);

        const sdk = await resolveSdk(outputRoot);
        if (sdk === undefined) {
          skip(unavailableMessage("the SDK is unavailable", false));

          return;
        }

        const label = moduleIds.join("+");
        if (!await restore(outputRoot, label)) {
          skip(unavailableMessage("the NuGet feed could not be reached", false));

          return;
        }

        await build(outputRoot, label);

        const listed = await runDotNet(outputRoot, ["sln", solutionFile, "list"]);
        expect(listed.code, `${label}\n${outputOf(listed)}`).toBe(0);
        expect(listedProjects(listed.stdout), label).toEqual(await projectFiles(outputRoot));

        if (moduleIds.includes("core")) {
          await expect(access(join(outputRoot, ...coreAssembly.split("/")))).resolves.toBeUndefined();
          await expect(access(join(outputRoot, ...unitTestAssembly.split("/")))).resolves.toBeUndefined();
          const expectedTests = moduleIds.reduce((sum, moduleId) => sum + (WALLET_TEST_COUNTS[moduleId] ?? 0), 0);
          await runTests(outputRoot, label, expectedTests);

          // The Microsoft Testing Platform generates this one type into the test root namespace.
          expect(
            await generatedTypesIn(join(outputRoot, "src", "test", "UnitTest.Core", "obj"), `${rootNamespace}.UnitTest.Core`),
            label,
          ).toEqual(["SelfRegisteredExtensions"]);
        }

        if (moduleIds.includes("infra-persistence")) {
          await expect(access(join(outputRoot, ...infraPersistenceAssembly.split("/")))).resolves.toBeUndefined();
          await expect(access(join(outputRoot, ...integrationTestAssembly.split("/")))).resolves.toBeUndefined();
          expect(
            await generatedTypesIn(
              join(outputRoot, "src", "test", "IntegrationTest.Infra.Persistence", "obj"),
              `${rootNamespace}.IntegrationTest.Infra.Persistence`,
            ),
            label,
          ).toEqual(["SelfRegisteredExtensions"]);
        }

        if (moduleIds.includes("bootstrap")) {
          await expect(access(join(outputRoot, ...bootstrapAssembly.split("/")))).resolves.toBeUndefined();
          await expect(access(join(outputRoot, ...bootstrapTestAssembly.split("/")))).resolves.toBeUndefined();
          expect(
            await generatedTypesIn(
              join(outputRoot, "src", "test", "IntegrationTest.Bootstrap", "obj"),
              `${rootNamespace}.IntegrationTest.Bootstrap`,
            ),
            label,
          ).toEqual(["SelfRegisteredExtensions"]);

          // What the Web SDK adds to Core's implicit usings is exactly what the adapter says Bootstrap can see (ADR-106 D4).
          const bootstrapUsings = await globalUsings(join(outputRoot, "src", "main", "Bootstrap", "obj"));
          const coreUsings = await globalUsings(join(outputRoot, "src", "main", "Core", "obj"));
          expect(bootstrapUsings.filter((namespace) => !coreUsings.includes(namespace)), label).toEqual(
            [...DOTNET_WEB_SDK_IMPLICIT_USINGS],
          );
        }

        if (moduleIds.includes("web-api")) {
          await expect(access(join(outputRoot, ...webApiAssembly.split("/")))).resolves.toBeUndefined();
          await expect(access(join(outputRoot, ...webApiTestAssembly.split("/")))).resolves.toBeUndefined();
          expect(
            await generatedTypesIn(
              join(outputRoot, "src", "test", "IntegrationTest.EntryPoint.WebApi", "obj"),
              `${rootNamespace}.IntegrationTest.EntryPoint.WebApi`,
            ),
            label,
          ).toEqual(["SelfRegisteredExtensions"]);
        }
      });
    }
  }, dotnetSmokeTimeoutMs * 24);

  // Every other test builds and tests in Debug, as the generated README does. Only this one runs what the generated CI runs.
  it.for([
    ["memory", Object.values(WALLET_TEST_COUNTS).reduce((sum, count) => sum + count, 0)],
    ["efcore", WALLET_EFCORE_TEST_COUNT],
  ] as const)("passes every test with the commands of the generated workflow on a clean checkout with %s", async ([persistence, expectedTests], { skip }) => {
    await withTemporaryRoot(async (outputRoot) => {
      await generate(["build", "bootstrap", "core", "infra-persistence", "web-api"], outputRoot, modelPath, ["--option", `persistence=${persistence}`]);
      const commands = await workflowCommands(outputRoot);
      expect(commands.map(([verb]) => verb)).toEqual(["restore", "build", "test"]);

      if (await resolveSdk(outputRoot) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }

      for (const command of commands) {
        // The command stays as generated: a variable, not an argument, keeps the compiler server from outliving the test.
        const result = await runDotNet(outputRoot, command, dotnetSmokeTimeoutMs, { UseSharedCompilation: "false" });
        const label = `${persistence}: dotnet ${command.join(" ")}\n${outputOf(result)}`;
        if (isFeedUnavailable(result)) {
          const message = unavailableMessage("the NuGet feed could not be reached", dotnetSmokeRequired());
          if (dotnetSmokeRequired()) throw new Error(label);
          console.warn(message);
          skip(message);

          return;
        }

        expect(result.code, label).toBe(0);
        expect(codedDiagnostics(outputOf(result)), label).toEqual([]);
        if (command[0] === "test") {
          expect(parseTestSummary(result.stdout), label).toEqual({ total: expectedTests, failed: 0, succeeded: expectedTests });
        }
      }
    });
  }, dotnetSmokeTimeoutMs * 4);

  it("builds and tests an entity of every primitive type, required and optional", async ({ skip }) => {
    expect(PRIMITIVES_TEST_COUNT).toBe(457);

    await withTemporaryRoot(async (outputRoot) => {
      const model = join(outputRoot, "primitives-model.yaml");
      await writeFile(model, primitivesModel());
      const generated = join(outputRoot, "generated");
      await mkdir(generated);
      await generate(["build", "bootstrap", "core", "infra-persistence", "web-api"], generated, model);

      if (await resolveSdk(generated) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }

      if (!await restore(generated, "primitives", primitivesSolution)) {
        skip(unavailableMessage("the NuGet feed could not be reached", false));

        return;
      }

      await build(generated, "primitives", primitivesSolution);
      await runTests(generated, "primitives", PRIMITIVES_TEST_COUNT, primitivesSolution);
    });
  }, dotnetSmokeTimeoutMs * 5);

  it("compiles with every name the validator accepts as a root segment and as a feature", async ({ skip }) => {
    const sdkRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-names-"));
    try {
      if (await resolveSdk(sdkRoot) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }
    } finally {
      await rm(sdkRoot, { recursive: true, force: true });
    }

    const cells = [[false, "memory"], [false, "efcore"], [true, "memory"], [true, "efcore"]] as const;
    const results = new Map<string, readonly string[] | undefined>();
    const pending = [...cells];
    const work = async (): Promise<void> => {
      for (let cell = pending.shift(); cell !== undefined; cell = pending.shift()) {
        const [related, persistence] = cell;
        results.set(`${related ? "related" : "plain"} ${persistence}`, await buildWithEveryAcceptedName(related, persistence));
      }
    };
    // Two builds at a time: more compete for the same processors.
    await Promise.all([work(), work()]);

    if ([...results.values()].includes(undefined)) {
      const message = unavailableMessage("the NuGet feed could not be reached", dotnetSmokeRequired());
      if (dotnetSmokeRequired()) throw new Error(message);
      skip(message);

      return;
    }

    expect(Object.fromEntries(results)).toEqual({
      "plain memory": [], "plain efcore": [], "related memory": [], "related efcore": [],
    });
  }, dotnetSmokeTimeoutMs * 4);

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
      // Core alone has no package to restore, so this probe needs no network.
      const built = await runDotNet(outputRoot, [
        "build",
        join("src", "main", "Core", "Core.csproj"),
        "--disable-build-servers",
        "-nologo",
      ]);

      expect(built.code).not.toBe(0);
      expect(outputOf(built)).toContain("error CS8618");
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
      const run = await runDotNet(outputRoot, ["run", implicitUsingScript, "--", listing]);
      expect(run.code, outputOf(run)).toBe(0);

      const derived = (await readFile(listing, "utf8"))
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.split("\t") as [string, string]);
      const adapter = [...IMPLICIT_USING_TYPE_NAMES.entries()];

      expect(derived.length).toBeGreaterThan(0);
      expect(adapter).toEqual(derived);
    });
  }, dotnetSmokeTimeoutMs);

  it("keeps the test-framework, web API and EF Core type names in step with the restored packages", async ({ skip }) => {
    await withTemporaryRoot(async (outputRoot) => {
      // The web API list derives from IntegrationTest.Bootstrap, which pulls in the OpenAPI and Mvc.Testing packages.
      // The EF Core list derives from IntegrationTest.Infra.Persistence, which has them only with efcore.
      await generate(["build", "bootstrap", "core", "infra-persistence", "web-api"], outputRoot, modelPath, ["--option", "persistence=efcore"]);

      if (await resolveSdk(outputRoot) === undefined) {
        skip(unavailableMessage("the SDK is unavailable", false));

        return;
      }

      if (!await restore(outputRoot, "test-framework")) {
        skip(unavailableMessage("the NuGet feed could not be reached", false));

        return;
      }

      const listing = join(outputRoot, "test-framework-type-names.txt");
      const run = await runDotNet(outputRoot, [
        "run",
        testFrameworkScript,
        "--",
        join(outputRoot, ...unitTestAssets.split("/")),
        listing,
      ]);
      expect(run.code, outputOf(run)).toBe(0);

      const derived = (await readFile(listing, "utf8"))
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.split("\t") as [string, string]);
      const adapter = [...TEST_FRAMEWORK_TYPE_NAMES.entries()];

      expect(derived.length).toBeGreaterThan(0);
      expect(adapter).toEqual(derived);

      const webApiListing = join(outputRoot, "web-api-type-names.txt");
      const webApiRun = await runDotNet(outputRoot, [
        "run",
        webApiScript,
        "--",
        join(outputRoot, ...bootstrapTestAssets.split("/")),
        webApiListing,
      ]);
      expect(webApiRun.code, outputOf(webApiRun)).toBe(0);

      const derivedWebApi = (await readFile(webApiListing, "utf8"))
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.split("\t") as [string, string]);
      const adapterWebApi = [...WEB_API_TYPE_NAMES.entries()].flatMap(([name, namespaces]) =>
        namespaces.map((namespace): [string, string] => [name, namespace]));

      expect(derivedWebApi.length).toBeGreaterThan(0);
      expect(adapterWebApi).toEqual(derivedWebApi);

      const efCoreListing = join(outputRoot, "ef-core-type-names.txt");
      const efCoreRun = await runDotNet(outputRoot, [
        "run",
        testFrameworkScript,
        "--",
        join(outputRoot, ...persistenceTestAssets.split("/")),
        efCoreListing,
        EF_CORE_NAMESPACE,
      ]);
      expect(efCoreRun.code, outputOf(efCoreRun)).toBe(0);

      const derivedEfCore = (await readFile(efCoreListing, "utf8")).split("\n").filter((line) => line.length > 0);

      expect(derivedEfCore.length).toBeGreaterThan(0);
      expect([...EF_CORE_TYPE_NAMES].map((name) => `${name}\t${EF_CORE_NAMESPACE}`)).toEqual(derivedEfCore);
    });
  }, dotnetSmokeTimeoutMs * 4);
});
