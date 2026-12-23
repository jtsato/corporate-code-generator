import { execFile } from "node:child_process";
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");
const profileId = "dotnet-clean-architecture";
const modelPath = "examples/wallet-service/model.yaml";

/** Every module the profile declares, so a new module cannot silently skip this gate. */
const MODULE_IDS = ["build", "core", "infra-persistence", "web-api", "bootstrap"] as const;
type BoundaryModuleId = (typeof MODULE_IDS)[number];
type PersistenceOption = "memory" | "efcore";
type ModelVariantId = "default" | "audited";

const PERSISTENCE_OPTIONS: readonly PersistenceOption[] = ["memory", "efcore"];
const MODEL_VARIANTS: readonly { readonly id: ModelVariantId; readonly path: string }[] = [
  { id: "default", path: modelPath },
  { id: "audited", path: "examples/audited-wallet-service/model.yaml" },
];

const PROJECTS_BY_MODULE: Readonly<Record<BoundaryModuleId, readonly string[]>> = {
  build: [],
  core: [
    "src/main/Core/Core.csproj",
    "src/test/UnitTest.Core/UnitTest.Core.csproj",
  ],
  "infra-persistence": [
    "src/main/Infra.Persistence/Infra.Persistence.csproj",
    "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
  ],
  "web-api": [
    "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
    "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
  ],
  bootstrap: [
    "src/main/Bootstrap/Bootstrap.csproj",
    "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
  ],
};

const MODULE_REQUIREMENTS: Readonly<Record<BoundaryModuleId, readonly BoundaryModuleId[]>> = {
  build: [],
  core: [],
  "infra-persistence": ["core"],
  "web-api": ["core"],
  bootstrap: ["core", "infra-persistence", "web-api"],
};

const EXPECTED_PROJECT_REFERENCES: Readonly<Record<string, readonly string[]>> = {
  "src/main/Core/Core.csproj": [],
  "src/main/Infra.Persistence/Infra.Persistence.csproj": ["../Core/Core.csproj"],
  "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj": ["../Core/Core.csproj"],
  "src/main/Bootstrap/Bootstrap.csproj": [
    "../Core/Core.csproj",
    "../EntryPoint.WebApi/EntryPoint.WebApi.csproj",
    "../Infra.Persistence/Infra.Persistence.csproj",
  ],
  "src/test/UnitTest.Core/UnitTest.Core.csproj": ["../../main/Core/Core.csproj"],
  "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj": [
    "../../main/Infra.Persistence/Infra.Persistence.csproj",
  ],
  "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj": [
    "../../main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
  ],
  "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj": [
    "../../main/Bootstrap/Bootstrap.csproj",
  ],
};

const EXPECTED_BOUNDARY_COUNTS: Readonly<{
  readonly [variant in ModelVariantId]: Readonly<{
    readonly [persistence in PersistenceOption]: Readonly<Record<BoundaryModuleId, number>>;
  }>;
}> = {
  default: {
    memory: { build: 10, core: 72, "infra-persistence": 97, "web-api": 108, bootstrap: 142 },
    efcore: { build: 10, core: 72, "infra-persistence": 99, "web-api": 108, bootstrap: 145 },
  },
  audited: {
    memory: { build: 10, core: 73, "infra-persistence": 98, "web-api": 109, bootstrap: 145 },
    efcore: { build: 10, core: 73, "infra-persistence": 100, "web-api": 109, bootstrap: 148 },
  },
};

const EXPECTED_FULL_COUNTS: Readonly<Record<ModelVariantId, Readonly<Record<PersistenceOption, number>>>> = {
  default: { memory: 153, efcore: 156 },
  audited: { memory: 156, efcore: 159 },
};

/** Two relationships to one parent, one of them optional, a chain of parents and an audited one. */
const relationshipModelPath = "tests/fixtures/dotnet-postgresql/relationships.yaml";
const EXPECTED_RELATIONSHIP_COUNTS: Readonly<Record<PersistenceOption, Readonly<Record<"bootstrap" | "full", number>>>> = {
  memory: { bootstrap: 363, full: 374 },
  efcore: { bootstrap: 371, full: 382 },
};

const BUILD_PATHS = [
  "global.json",
  "Directory.Build.props",
  "Directory.Packages.props",
  "nuget.config",
  "wallet-service.slnx",
  ".gitignore",
  "Dockerfile",
  ".dockerignore",
  "docker-compose.yml",
  "README.md",
] as const;

const CI_PATHS = [".github/workflows/dotnet-ci.yml"] as const;

const CORE_PATHS = [
  "src/main/Core/Core.csproj",
  "src/main/Core/Commons/Exceptions/CoreException.cs",
  "src/main/Core/Commons/Exceptions/FieldViolation.cs",
  "src/main/Core/Commons/Exceptions/ValidationException.cs",
  "src/main/Core/Commons/Exceptions/NotFoundException.cs",
  "src/main/Core/Commons/Exceptions/ConflictException.cs",
  "src/main/Core/Commons/Paging/PageRequest.cs",
  "src/main/Core/Commons/Paging/PageResult.cs",
  "src/main/Core/Commons/Paging/SortDirection.cs",
  "src/main/Core/Commons/Paging/SortOrder.cs",
  "src/main/Core/Commons/Filters/FilterOperator.cs",
  "src/main/Core/Commons/Filters/FilterCondition.cs",
  "src/main/Core/Commons/Filters/FilterExpression.cs",
  "src/main/Core/Domains/Wallets/Models/Wallet.cs",
  "src/main/Core/Domains/Wallets/Commands/CreateWalletCommand.cs",
  "src/main/Core/Domains/Wallets/Commands/CreateWalletCommandValidator.cs",
  "src/main/Core/Domains/Wallets/Queries/GetWalletByIdQuery.cs",
  "src/main/Core/Domains/Wallets/Queries/GetWalletByIdQueryValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/ICreateWalletGateway.cs",
  "src/main/Core/Domains/Wallets/Gateways/IGetWalletByIdGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/ICreateWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/CreateWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/IGetWalletByIdUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/GetWalletByIdUseCase.cs",
  "src/main/Core/Domains/Wallets/Queries/GetWalletPageQuery.cs",
  "src/main/Core/Domains/Wallets/Queries/GetWalletPageQueryValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IGetWalletPageGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IGetWalletPageUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/GetWalletPageUseCase.cs",
  "src/main/Core/Domains/Wallets/Commands/UpdateWalletCommand.cs",
  "src/main/Core/Domains/Wallets/Commands/UpdateWalletCommandValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IUpdateWalletGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IUpdateWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/UpdateWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/Commands/PatchWalletCommand.cs",
  "src/main/Core/Domains/Wallets/Commands/PatchWalletCommandValidator.cs",
  "src/main/Core/Domains/Wallets/UseCases/IPatchWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/PatchWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/Commands/DeleteWalletCommand.cs",
  "src/main/Core/Domains/Wallets/Commands/DeleteWalletCommandValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IDeleteWalletGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IDeleteWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/DeleteWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/Models/WalletTombstone.cs",
  "src/main/Core/Domains/Wallets/Commands/RestoreWalletCommand.cs",
  "src/main/Core/Domains/Wallets/Commands/RestoreWalletCommandValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IRestoreWalletGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IRestoreWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/RestoreWalletUseCase.cs",
  "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletByIdQuery.cs",
  "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletByIdQueryValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IGetDeletedWalletByIdGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IGetDeletedWalletByIdUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/GetDeletedWalletByIdUseCase.cs",
  "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletPageQuery.cs",
  "src/main/Core/Domains/Wallets/Queries/GetDeletedWalletPageQueryValidator.cs",
  "src/main/Core/Domains/Wallets/Gateways/IGetDeletedWalletPageGateway.cs",
  "src/main/Core/Domains/Wallets/UseCases/IGetDeletedWalletPageUseCase.cs",
  "src/main/Core/Domains/Wallets/UseCases/GetDeletedWalletPageUseCase.cs",
  "src/test/UnitTest.Core/UnitTest.Core.csproj",
  "src/test/UnitTest.Core/Commons/Exceptions/ConflictExceptionTests.cs",
  "src/test/UnitTest.Core/Commons/Paging/PageRequestTests.cs",
  "src/test/UnitTest.Core/Commons/Paging/PageResultTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/CreateWalletUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetWalletByIdUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetWalletPageUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/UpdateWalletUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/PatchWalletUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/DeleteWalletUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/RestoreWalletUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetDeletedWalletByIdUseCaseTests.cs",
  "src/test/UnitTest.Core/Domains/Wallets/UseCases/GetDeletedWalletPageUseCaseTests.cs",
] as const;

const INFRA_PERSISTENCE_PATHS = [
  "src/main/Infra.Persistence/Infra.Persistence.csproj",
  "src/main/Infra.Persistence/Commons/Filters/InMemoryFilter.cs",
  "src/main/Infra.Persistence/Commons/Sorting/InMemorySort.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Models/WalletEntity.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Mappers/WalletMapper.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Repositories/WalletRepository.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/CreateWalletProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/GetWalletByIdProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/GetWalletPageProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/UpdateWalletProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/DeleteWalletProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/RestoreWalletProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletByIdProvider.cs",
  "src/main/Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletPageProvider.cs",
  "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
  "src/test/IntegrationTest.Infra.Persistence/Commons/Filters/InMemoryFilterTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Commons/Sorting/InMemorySortTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/CreateWalletProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetWalletByIdProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetWalletPageProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/UpdateWalletProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/DeleteWalletProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/RestoreWalletProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletByIdProviderTests.cs",
  "src/test/IntegrationTest.Infra.Persistence/Domains/Wallets/Providers/GetDeletedWalletPageProviderTests.cs",
] as const;

const WEB_API_PATHS = [
  "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
  "src/main/EntryPoint.WebApi/Commons/Models/ResponseStatus.cs",
  "src/main/EntryPoint.WebApi/Commons/Models/ResponseStatusField.cs",
  "src/main/EntryPoint.WebApi/Commons/Exceptions/WebApiExceptionHandler.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/InvariantText.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/DateTimeOffsetJsonConverter.cs",
  "src/main/EntryPoint.WebApi/Commons/WebApiRegistrations.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/FilterValueKind.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/FilterFieldDefinition.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/FilterParser.cs",
  "src/main/EntryPoint.WebApi/Commons/Presenters/SortParser.cs",
  "src/main/EntryPoint.WebApi/Commons/Localization/LocaleNegotiation.cs",
  "src/main/EntryPoint.WebApi/Commons/Localization/MessageCatalog.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/CreateWalletRequest.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/UpdateWalletRequest.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/PatchWalletRequest.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletResponse.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Presenters/WalletPresenter.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/EntryPoints/WalletEndpoints.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletPageResponse.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletTombstoneResponse.cs",
  "src/main/EntryPoint.WebApi/Domains/Wallets/Models/WalletTombstonePageResponse.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/WebApiTestHost.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/HealthEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Exceptions/WebApiExceptionHandlerTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Presenters/DateTimeOffsetJsonConverterTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Localization/LocaleNegotiationTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Commons/Localization/MessageCatalogTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/CreateWalletEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/GetWalletByIdEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/GetWalletPageEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/UpdateWalletEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/PatchWalletEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/DeleteWalletEndpointTests.cs",
  "src/test/IntegrationTest.EntryPoint.WebApi/Domains/Wallets/EntryPoints/FakeWalletGateway.cs",
] as const;

const BOOTSTRAP_PATHS = [
  "src/main/Bootstrap/Bootstrap.csproj",
  "src/main/Bootstrap/Program.cs",
  "src/main/Bootstrap/appsettings.json",
  "src/main/Bootstrap/appsettings.Development.json",
  "src/main/Bootstrap/Commons/CoreRegistrations.cs",
  "src/main/Bootstrap/Commons/InfraPersistenceRegistrations.cs",
  "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
  "src/test/IntegrationTest.Bootstrap/Commons/CompositionRootTests.cs",
  "src/test/IntegrationTest.Bootstrap/Commons/OpenApiDocumentTests.cs",
] as const;

const GENERATED_PATHS = [
  ...BUILD_PATHS,
  ...CI_PATHS,
  ...CORE_PATHS,
  ...INFRA_PERSISTENCE_PATHS,
  ...WEB_API_PATHS,
  ...BOOTSTRAP_PATHS,
] as const;

interface CommandResult { readonly code: number; readonly stdout: string; readonly stderr: string; }

async function runCli(args: readonly string[]): Promise<CommandResult> {
  try {
    const result = await execFileAsync(process.execPath, [cliEntryPoint, ...args], { cwd: repoRoot });
    return { code: 0, stdout: result.stdout, stderr: result.stderr };
  } catch (error) {
    const failure = error as { code?: number; stdout?: string; stderr?: string };
    return { code: typeof failure.code === "number" ? failure.code : 1, stdout: failure.stdout ?? "", stderr: failure.stderr ?? "" };
  }
}

// Generated dotfiles are stored without their leading dot, as in the other golden trees.
function goldenPath(targetPath: string): string {
  if (targetPath === "Dockerfile") return "dockerfile";
  if (targetPath === ".gitignore") return "gitignore";
  if (targetPath === ".dockerignore") return "dockerignore";

  return targetPath;
}

function goldenModule(targetPath: string): string {
  if (targetPath.startsWith("src/main/Core/") || targetPath.startsWith("src/test/UnitTest.Core/")) return "core";
  if (
    targetPath.startsWith("src/main/Infra.Persistence/") ||
    targetPath.startsWith("src/test/IntegrationTest.Infra.Persistence/")
  ) {
    return "infra-persistence";
  }

  if (
    targetPath.startsWith("src/main/EntryPoint.WebApi/") ||
    targetPath.startsWith("src/test/IntegrationTest.EntryPoint.WebApi/")
  ) {
    return "web-api";
  }

  if (
    targetPath.startsWith("src/main/Bootstrap/") ||
    targetPath.startsWith("src/test/IntegrationTest.Bootstrap/")
  ) {
    return "bootstrap";
  }

  return "build";
}

function plannedPaths(dryRunOutput: string): readonly string[] {
  return [...dryRunOutput.matchAll(/^ {2}CREATE (.+)$/gm)].map((match) => match[1] as string);
}

async function listFiles(root: string): Promise<readonly string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(root.length + 1).replaceAll("\\", "/"))
    .sort();
}

function closureOf(moduleId: BoundaryModuleId): readonly BoundaryModuleId[] {
  const selected = new Set<BoundaryModuleId>([moduleId]);
  const pending: BoundaryModuleId[] = [moduleId];

  while (pending.length > 0) {
    const current = pending.pop() as BoundaryModuleId;
    for (const required of MODULE_REQUIREMENTS[current]) {
      if (selected.has(required)) continue;
      selected.add(required);
      pending.push(required);
    }
  }

  return MODULE_IDS.filter((candidate) => selected.has(candidate));
}

function projectPathsOf(moduleIds: readonly BoundaryModuleId[]): readonly string[] {
  return [...new Set(moduleIds.flatMap((moduleId) => PROJECTS_BY_MODULE[moduleId]))].sort();
}

function expectedProjectsFor(moduleId: BoundaryModuleId): readonly string[] {
  return projectPathsOf(closureOf(moduleId));
}

async function projectFiles(root: string): Promise<readonly string[]> {
  return (await listFiles(root)).filter((path) => path.endsWith(".csproj"));
}

function projectReferencesOf(source: string): readonly string[] {
  return [...source.matchAll(/<ProjectReference\s+Include="([^"]+)"\s*\/>/g)]
    .map((match) => match[1] as string);
}

function solutionProjectsOf(source: string): readonly string[] {
  return [...source.matchAll(/<Project\s+Path="([^"]+)"\s*\/>/g)]
    .map((match) => (match[1] as string).replaceAll("\\", "/"))
    .sort();
}

function productionModuleOf(path: string): BoundaryModuleId | undefined {
  if (path.startsWith("src/main/Core/")) return "core";
  if (path.startsWith("src/main/Infra.Persistence/")) return "infra-persistence";
  if (path.startsWith("src/main/EntryPoint.WebApi/")) return "web-api";
  if (path.startsWith("src/main/Bootstrap/")) return "bootstrap";

  return undefined;
}

function forbiddenImportsOf(moduleId: BoundaryModuleId, persistence: PersistenceOption): readonly string[] {
  if (moduleId === "core") {
    return [
      "Microsoft.",
      "Io.Github.Jtsato.Walletservice.Infra.Persistence",
      "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi",
      "Io.Github.Jtsato.Walletservice.Bootstrap",
    ];
  }

  if (moduleId === "infra-persistence") {
    return [
      "Microsoft.",
      "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi",
      "Io.Github.Jtsato.Walletservice.Bootstrap",
    ];
  }

  if (moduleId === "web-api") {
    return [
      "Io.Github.Jtsato.Walletservice.Infra.Persistence",
      "Io.Github.Jtsato.Walletservice.Bootstrap",
    ];
  }

  return [];
}

async function boundaryViolations(root: string, persistence: PersistenceOption): Promise<readonly string[]> {
  const violations: string[] = [];
  const files = await listFiles(root);

  for (const project of await projectFiles(root)) {
    const expected = EXPECTED_PROJECT_REFERENCES[project];
    if (expected === undefined) {
      violations.push(`unexpected project '${project}'`);
      continue;
    }

    const actual = projectReferencesOf(await readFile(join(root, project), "utf8"));
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      violations.push(
        `${project} ProjectReference graph was ${JSON.stringify(actual)}; expected ${JSON.stringify(expected)}`,
      );
    }
  }

  for (const sourcePath of files.filter((path) => path.startsWith("src/main/") && path.endsWith(".cs"))) {
    const moduleId = productionModuleOf(sourcePath);
    if (moduleId === undefined) continue;

    const source = await readFile(join(root, sourcePath), "utf8");
    const forbidden = forbiddenImportsOf(moduleId, persistence);
    for (const line of source.split(/\r?\n/).map((candidate) => candidate.trim()).filter((candidate) => candidate.startsWith("using "))) {
      const imported = line.slice("using ".length).replace(/;$/, "");
      for (const prefix of forbidden) {
        const isAllowedEfCoreNamespace =
          moduleId === "infra-persistence" &&
          persistence === "efcore" &&
          prefix === "Microsoft." &&
          (imported === "Microsoft.EntityFrameworkCore" || imported.startsWith("Microsoft.EntityFrameworkCore."));
        if (imported.startsWith(prefix) && !isAllowedEfCoreNamespace) {
          violations.push(`${sourcePath} imports forbidden namespace '${imported}'`);
        }
      }
    }

    if (moduleId !== "bootstrap" && source.includes("TimeProvider")) {
      violations.push(`${sourcePath} references TimeProvider outside Bootstrap`);
    }
  }

  return violations;
}

describe("dotnet clean architecture smoke test", () => {
  it("validates, previews, and generates the .NET Golden Path", async () => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();

    const dryRunRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-dry-"));
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-output-"));
    try {
      const common = ["generate", modelPath, "--profile", profileId];

      const validation = await runCli(["validate", modelPath]);
      expect(validation.code).toBe(0);

      const dryRun = await runCli([...common, "--dry-run"]);
      expect(dryRun.code, dryRun.stderr).toBe(0);
      expect(dryRun.stdout).toContain(`CREATE: ${GENERATED_PATHS.length}`);
      expect([...plannedPaths(dryRun.stdout)].sort()).toEqual([...GENERATED_PATHS].sort());
      await expect(readdir(dryRunRoot)).resolves.toEqual([]);

      const generation = await runCli([...common, "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual([...GENERATED_PATHS].sort());

      for (const targetPath of GENERATED_PATHS) {
        const generated = await readFile(join(outputRoot, targetPath), "utf8");
        const golden = await readFile(
          join(repoRoot, "tests", "golden", profileId, goldenModule(targetPath), goldenPath(targetPath)),
          "utf8",
        );
        expect(generated, targetPath).toBe(golden);
      }

      const readme = await readFile(join(outputRoot, "README.md"), "utf8");
      expect(readme).toContain("`GetWalletPage`");
      expect(readme).toContain("`/wallets/{id}`");
      expect(readme).toContain("`/health-check/live`");
      expect(readme).toContain("`/health-check/ready`");
      expect(readme).toContain("`/openapi/v1.json`");
      expect(readme).toContain("Development");
      expect(readme).toContain("Cors:AllowedOrigins");
      expect(readme).toContain("en and pt-BR");
      expect(readme).toContain("HTTP 409");
      expect(readme).toContain("Continuous integration");
      expect(readme).toContain(".github/workflows/dotnet-ci.yml");
      expect(readme).toContain("NU1903");
      for (const forbidden of [".env", "relational"]) {
        expect(readme.toLowerCase(), `README contains ${forbidden}`).not.toContain(forbidden.toLowerCase());
      }

      const gitignore = await readFile(join(outputRoot, ".gitignore"), "utf8");
      for (const rule of ["bin/", "obj/", "TestResults/", "*.trx", "*.coverage", "*.coveragexml", "coverage/", "*.nupkg", "*.snupkg", ".vs/", ".idea/", ".vscode/", ".DS_Store", "Thumbs.db"]) {
        expect(gitignore, `missing .gitignore rule ${rule}`).toContain(rule);
      }
      expect(gitignore).not.toMatch(/^\*\.csproj$/m);
      expect(gitignore).not.toContain("appsettings.json");
    } finally {
      await rm(dryRunRoot, { recursive: true, force: true });
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("selects the build module alone and leaves an empty solution", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-build-"));
    try {
      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "build", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual([...BUILD_PATHS].sort());
      await expect(access(join(outputRoot, ".github/workflows/dotnet-ci.yml"))).rejects.toThrow();
      await expect(readFile(join(outputRoot, "wallet-service.slnx"), "utf8")).resolves.toBe("<Solution>\n</Solution>\n");
      const readme = await readFile(join(outputRoot, "README.md"), "utf8");
      expect(readme).toContain("only the modules selected");
      expect(readme).not.toContain("## Persistence");
      expect(readme).not.toContain("## HTTP API");
      expect(readme).not.toContain("## Host capabilities");
      expect(readme).not.toContain("dotnet run");
      expect(readme).not.toContain("Continuous integration");
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("selects the core module alone without any build file", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-core-"));
    try {
      const dryRun = await runCli(["generate", modelPath, "--profile", profileId, "--module", "core", "--dry-run"]);
      expect(dryRun.code, dryRun.stderr).toBe(0);
      expect(dryRun.stdout).toContain(`CREATE: ${CORE_PATHS.length}`);

      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "core", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual([...CORE_PATHS].sort());
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("selects the infra-persistence module alone, with core and without any build file", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-infra-"));
    try {
      const dryRun = await runCli(["generate", modelPath, "--profile", profileId, "--module", "infra-persistence", "--dry-run"]);
      expect(dryRun.code, dryRun.stderr).toBe(0);
      expect(dryRun.stdout).toContain(`CREATE: ${CORE_PATHS.length + INFRA_PERSISTENCE_PATHS.length}`);

      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "infra-persistence", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual([...CORE_PATHS, ...INFRA_PERSISTENCE_PATHS].sort());
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("selects the web-api module alone, with core and without any build file", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-web-api-"));
    try {
      const dryRun = await runCli(["generate", modelPath, "--profile", profileId, "--module", "web-api", "--dry-run"]);
      expect(dryRun.code, dryRun.stderr).toBe(0);
      expect(dryRun.stdout).toContain(`CREATE: ${CORE_PATHS.length + WEB_API_PATHS.length}`);

      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "web-api", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual([...CORE_PATHS, ...WEB_API_PATHS].sort());
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("selects the bootstrap module with every module it composes and without any build file", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-bootstrap-"));
    try {
      const dryRun = await runCli(["generate", modelPath, "--profile", profileId, "--module", "bootstrap", "--dry-run"]);
      expect(dryRun.code, dryRun.stderr).toBe(0);
      expect(dryRun.stdout).toContain(
        `CREATE: ${CORE_PATHS.length + INFRA_PERSISTENCE_PATHS.length + WEB_API_PATHS.length + BOOTSTRAP_PATHS.length}`,
      );

      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "bootstrap", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);
      expect(await listFiles(outputRoot)).toEqual(
        [...CORE_PATHS, ...INFRA_PERSISTENCE_PATHS, ...WEB_API_PATHS, ...BOOTSTRAP_PATHS].sort(),
      );
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("keeps the generated EntryPoint.WebApi on the shared framework and Core, and never on Infra.Persistence", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-web-api-purity-"));
    try {
      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "web-api", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);

      const allowedUsing = /^using (System(\.[A-Za-z]+)*|Microsoft\.AspNetCore(\.[A-Za-z]+)*|Microsoft\.Extensions\.(Configuration|DependencyInjection|Logging)|Io\.Github\.Jtsato\.Walletservice\.(Core|EntryPoint\.WebApi)(\.[A-Za-z]+)+);$/;
      for (const targetPath of WEB_API_PATHS.filter((path) => path.startsWith("src/main/EntryPoint.WebApi/"))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        expect(content, `${targetPath} references Infra`).not.toContain("Infra");
        if (targetPath.endsWith(".csproj")) {
          const references = content.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
          expect(references, targetPath).toEqual([
            '<FrameworkReference Include="Microsoft.AspNetCore.App" />',
            '<ProjectReference Include="../Core/Core.csproj" />',
          ]);
          expect(content, `${targetPath} pins a version`).not.toContain("Version=");
          continue;
        }

        for (const line of content.split("\n").filter((candidate) => candidate.startsWith("using "))) {
          expect(line, `${targetPath} imports outside the framework, Core and itself`).toMatch(allowedUsing);
        }
      }

      const integrationProject = await readFile(
        join(outputRoot, "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj"),
        "utf8",
      );
      const testReferences = integrationProject.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
      expect(testReferences).toEqual([
        '<PackageReference Include="Microsoft.AspNetCore.TestHost" />',
        '<PackageReference Include="xunit.v3" />',
        '<ProjectReference Include="../../main/EntryPoint.WebApi/EntryPoint.WebApi.csproj" />',
      ]);
      expect(integrationProject).not.toContain("Version=");
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("gives only Bootstrap the Web SDK and the reference to Infra.Persistence, and no environment or launch configuration", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-bootstrap-purity-"));
    try {
      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);

      const projects = GENERATED_PATHS.filter((path) => path.endsWith(".csproj"));
      for (const project of projects) {
        const content = await readFile(join(outputRoot, project), "utf8");
        expect(content.includes('Sdk="Microsoft.NET.Sdk.Web"'), `${project} Web SDK`).toBe(project === "src/main/Bootstrap/Bootstrap.csproj");
        if (project.startsWith("src/main/") && project !== "src/main/Bootstrap/Bootstrap.csproj") {
          expect(content, `${project} references Infra.Persistence`).not.toContain("Infra.Persistence.csproj");
        }
      }

      const bootstrapProject = await readFile(join(outputRoot, "src/main/Bootstrap/Bootstrap.csproj"), "utf8");
      const bootstrapReferences = bootstrapProject.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
      expect(bootstrapReferences).toEqual([
        '<PackageReference Include="Microsoft.AspNetCore.OpenApi" />',
        '<ProjectReference Include="../Core/Core.csproj" />',
        '<ProjectReference Include="../EntryPoint.WebApi/EntryPoint.WebApi.csproj" />',
        '<ProjectReference Include="../Infra.Persistence/Infra.Persistence.csproj" />',
      ]);
      expect(bootstrapProject).not.toContain("Version=");

      const testProject = await readFile(join(outputRoot, "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj"), "utf8");
      const testReferences = testProject.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
      expect(testReferences).toEqual([
        '<PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" />',
        '<PackageReference Include="xunit.v3" />',
        '<ProjectReference Include="../../main/Bootstrap/Bootstrap.csproj" />',
      ]);
      expect(testProject).not.toContain("Version=");

      const allowedUsing = /^using (Io\.Github\.Jtsato\.Walletservice(\.[A-Za-z]+)+);$/;
      for (const targetPath of BOOTSTRAP_PATHS.filter((path) => path.startsWith("src/main/Bootstrap/") && path.endsWith(".cs"))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        for (const line of content.split("\n").filter((candidate) => candidate.startsWith("using "))) {
          expect(line, `${targetPath} imports outside the generated namespaces`).toMatch(allowedUsing);
        }
      }

      // Bootstrap decides no culture, path base, clock or token handling; the later milestones own those.
      for (const targetPath of BOOTSTRAP_PATHS.filter((path) => path.endsWith(".cs"))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        for (const forbidden of ["CultureInfo", "UsePathBase", "DateTime.Now", "JwtSecurityTokenHandler"]) {
          expect(content, `${targetPath} contains ${forbidden}`).not.toContain(forbidden);
        }
      }

      const settings = await readFile(join(outputRoot, "src/main/Bootstrap/appsettings.json"), "utf8");
      expect(settings).not.toContain("Urls");
      expect(settings).not.toContain("Kestrel");
      expect(settings).toContain('"AllowedHosts": "*"');
      expect(settings).toContain('"AllowedOrigins": []');
      await expect(readFile(join(outputRoot, "src/main/Bootstrap/appsettings.Development.json"), "utf8")).resolves.toContain(
        '"AllowedOrigins": []',
      );
      expect(await listFiles(outputRoot)).not.toContain("src/main/Bootstrap/Properties/launchSettings.json");
      expect((await listFiles(outputRoot)).some((path) => path.endsWith("launchSettings.json"))).toBe(false);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("keeps the generated Infra.Persistence free of packages and of anything but Core and the base class library", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-infra-purity-"));
    try {
      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "infra-persistence", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);

      const allowedUsing = /^using (System\.Collections\.Concurrent|Io\.Github\.Jtsato\.Walletservice\.(Core|Infra\.Persistence)(\.[A-Za-z]+)+);$/;
      for (const targetPath of INFRA_PERSISTENCE_PATHS.filter((path) => path.startsWith("src/main/Infra.Persistence/"))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        if (targetPath.endsWith(".csproj")) {
          const scanned = content.replace('Sdk="Microsoft.NET.Sdk"', "");
          const references = content.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
          expect(references, targetPath).toEqual(['<ProjectReference Include="../Core/Core.csproj" />']);
          for (const forbidden of ["PackageReference", "FrameworkReference", "Version=", "Microsoft."]) {
            expect(scanned, `${targetPath} contains '${forbidden}'`).not.toContain(forbidden);
          }
          continue;
        }

        expect(content, `${targetPath} references Microsoft.`).not.toContain("Microsoft.");
        for (const line of content.split("\n").filter((candidate) => candidate.startsWith("using "))) {
          expect(line, `${targetPath} imports outside Core and Infra.Persistence`).toMatch(allowedUsing);
        }
      }

      const integrationProject = await readFile(
        join(outputRoot, "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj"),
        "utf8",
      );
      const testReferences = integrationProject.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
      expect(testReferences).toEqual([
        '<PackageReference Include="xunit.v3" />',
        '<ProjectReference Include="../../main/Infra.Persistence/Infra.Persistence.csproj" />',
      ]);
      expect(integrationProject).not.toContain("Version=");
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("keeps the generated Core free of package, project and framework references", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-purity-"));
    try {
      const generation = await runCli(["generate", modelPath, "--profile", profileId, "--module", "core", "--output", outputRoot]);
      expect(generation.code, generation.stderr).toBe(0);

      const corePrefix = "src/main/Core/";
      const allowedUsing = /^using Io\.Github\.Jtsato\.Walletservice\.Core(\.[A-Za-z]+)+;$/;
      for (const targetPath of CORE_PATHS.filter((path) => path.startsWith(corePrefix))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        if (targetPath.endsWith(".csproj")) {
          // The project's own Sdk attribute names Microsoft.NET.Sdk; only references are forbidden there.
          const scanned = content.replace('Sdk="Microsoft.NET.Sdk"', "");
          for (const forbidden of ["PackageReference", "ProjectReference", "FrameworkReference", "Reference ", "Microsoft."]) {
            expect(scanned, `${targetPath} contains '${forbidden}'`).not.toContain(forbidden);
          }
          continue;
        }

        expect(content, `${targetPath} references Microsoft.`).not.toContain("Microsoft.");
        for (const line of content.split("\n").filter((candidate) => candidate.startsWith("using "))) {
          expect(line, `${targetPath} imports outside Core`).toMatch(allowedUsing);
        }
      }

      const unitTestProject = await readFile(join(outputRoot, "src/test/UnitTest.Core/UnitTest.Core.csproj"), "utf8");
      const references = unitTestProject.split("\n").map((line) => line.trim()).filter((line) => line.includes("Reference "));
      expect(references).toEqual([
        '<PackageReference Include="xunit.v3" />',
        '<ProjectReference Include="../../main/Core/Core.csproj" />',
      ]);

      for (const targetPath of CORE_PATHS.filter((path) => path.endsWith(".csproj"))) {
        const content = await readFile(join(outputRoot, targetPath), "utf8");
        expect(content, `${targetPath} pins a version`).not.toContain("Version=");
      }
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("generates byte-identical output twice", async () => {
    const first = await mkdtemp(join(tmpdir(), "ccg-dotnet-det1-"));
    const second = await mkdtemp(join(tmpdir(), "ccg-dotnet-det2-"));
    try {
      for (const outputRoot of [first, second]) {
        const generation = await runCli(["generate", modelPath, "--profile", profileId, "--output", outputRoot]);
        expect(generation.code, generation.stderr).toBe(0);
      }

      const files = await listFiles(first);
      expect(files).toEqual(await listFiles(second));
      for (const file of files) {
        expect(await readFile(join(first, file))).toEqual(await readFile(join(second, file)));
      }
    } finally {
      await rm(first, { recursive: true, force: true });
      await rm(second, { recursive: true, force: true });
    }
  }, 60_000);

  it("generates every example model", async () => {
    const examples = (await readdir(join(repoRoot, "examples"), { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => `examples/${entry.name}/model.yaml`);
    expect(examples.length).toBeGreaterThan(0);

    for (const example of examples) {
      const dryRun = await runCli(["generate", example, "--profile", profileId, "--dry-run"]);
      expect(dryRun.code, `${example}: ${dryRun.stderr}`).toBe(0);
      // A relationship needs core, infra-persistence, web-api and bootstrap; a selection without all of
      // them must be rejected (GEN001) instead of generating a partial application.
      if ((await readFile(join(repoRoot, example), "utf8")).includes("relationships:")) {
        const partial = await runCli(["generate", example, "--profile", profileId, "--module", "core", "--dry-run"]);
        expect(partial.code, `${example}: ${partial.stdout}`).not.toBe(0);
        expect(`${partial.stdout}${partial.stderr}`, example).toContain("GEN001");
      }
    }
  }, 120_000);

  it("rejects a model without a namespace with DOTNET001 and writes nothing", async () => {
    const workRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-invalid-"));
    try {
      const invalidModel = join(workRoot, "model.yaml");
      await writeFile(invalidModel, [
        'schemaVersion: "1.0"',
        "application:",
        "  name: no-namespace",
        "entities:",
        "  - name: Wallet",
        "    attributes:",
        "      - name: id",
        "        type: uuid",
        "        identifier: true",
        "        required: true",
        "",
      ].join("\n"));
      const outputRoot = join(workRoot, "out");
      await mkdir(outputRoot);

      const generation = await runCli(["generate", invalidModel, "--profile", profileId, "--output", outputRoot]);
      expect(generation.code).toBe(1);
      expect(generation.stderr).toContain("DOTNET001");
      await expect(readdir(outputRoot)).resolves.toEqual([]);
    } finally {
      await rm(workRoot, { recursive: true, force: true });
    }
  }, 60_000);

  it("proves module boundaries for every selection, persistence option and audited variant", async () => {
    for (const variant of MODEL_VARIANTS) {
      for (const persistence of PERSISTENCE_OPTIONS) {
        for (const moduleId of MODULE_IDS) {
          const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-boundary-selection-"));
          try {
            const generation = await runCli([
              "generate",
              variant.path,
              "--profile",
              profileId,
              "--option",
              `persistence=${persistence}`,
              "--module",
              moduleId,
              "--output",
              outputRoot,
            ]);
            expect(generation.code, `${variant.id}/${persistence}/${moduleId}: ${generation.stderr}`).toBe(0);
            expect(await listFiles(outputRoot), `${variant.id}/${persistence}/${moduleId} inventory`).toHaveLength(
              EXPECTED_BOUNDARY_COUNTS[variant.id][persistence][moduleId],
            );
            expect(await projectFiles(outputRoot), `${variant.id}/${persistence}/${moduleId} projects`).toEqual(
              expectedProjectsFor(moduleId),
            );
            expect(
              await boundaryViolations(outputRoot, persistence),
              `${variant.id}/${persistence}/${moduleId} boundary violations`,
            ).toEqual([]);
          } finally {
            await rm(outputRoot, { recursive: true, force: true });
          }
        }

        const fullRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-boundary-full-"));
        try {
          const generation = await runCli([
            "generate",
            variant.path,
            "--profile",
            profileId,
            "--option",
            `persistence=${persistence}`,
            "--output",
            fullRoot,
          ]);
          expect(generation.code, `${variant.id}/${persistence}/full: ${generation.stderr}`).toBe(0);
          expect(await listFiles(fullRoot), `${variant.id}/${persistence}/full inventory`).toHaveLength(
            EXPECTED_FULL_COUNTS[variant.id][persistence],
          );
          const expectedProjects = projectPathsOf(MODULE_IDS);
          expect(await projectFiles(fullRoot), `${variant.id}/${persistence}/full projects`).toEqual(expectedProjects);
          expect(await boundaryViolations(fullRoot, persistence), `${variant.id}/${persistence}/full boundaries`).toEqual([]);
          expect(
            solutionProjectsOf(await readFile(join(fullRoot, "wallet-service.slnx"), "utf8")),
            `${variant.id}/${persistence}/full solution projects`,
          ).toEqual(expectedProjects);
        } finally {
          await rm(fullRoot, { recursive: true, force: true });
        }
      }
    }

    const mutationRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-boundary-mutation-"));
    try {
      const generation = await runCli([
        "generate",
        modelPath,
        "--profile",
        profileId,
        "--option",
        "persistence=memory",
        "--output",
        mutationRoot,
      ]);
      expect(generation.code, generation.stderr).toBe(0);

      const webApiProject = join(mutationRoot, "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj");
      const originalProject = await readFile(webApiProject, "utf8");
      await writeFile(
        webApiProject,
        originalProject.replace(
          "</Project>",
          '  <ItemGroup><ProjectReference Include="../Infra.Persistence/Infra.Persistence.csproj" /></ItemGroup>\n\n</Project>',
        ),
      );
      const projectMutationViolations = await boundaryViolations(mutationRoot, "memory");
      expect(projectMutationViolations.some((violation) => violation.includes("EntryPoint.WebApi.csproj") && violation.includes("ProjectReference"))).toBe(true);
      await writeFile(webApiProject, originalProject);

      const webApiSource = join(mutationRoot, "src/main/EntryPoint.WebApi/Commons/WebApiRegistrations.cs");
      const originalSource = await readFile(webApiSource, "utf8");
      await writeFile(
        webApiSource,
        `using Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Wallets.Repositories;\n${originalSource}`,
      );
      const namespaceMutationViolations = await boundaryViolations(mutationRoot, "memory");
      expect(namespaceMutationViolations.some((violation) => violation.includes("WebApiRegistrations.cs") && violation.includes("forbidden namespace"))).toBe(true);

      const efCoreMutationRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-boundary-efcore-mutation-"));
      try {
        const efCoreGeneration = await runCli([
          "generate",
          modelPath,
          "--profile",
          profileId,
          "--option",
          "persistence=efcore",
          "--module",
          "infra-persistence",
          "--output",
          efCoreMutationRoot,
        ]);
        expect(efCoreGeneration.code, efCoreGeneration.stderr).toBe(0);

        const efCoreSource = join(
          efCoreMutationRoot,
          "src/main/Infra.Persistence/Database/ApplicationDbContext.cs",
        );
        const originalEfCoreSource = await readFile(efCoreSource, "utf8");
        await writeFile(
          efCoreSource,
          `using Microsoft.Extensions.DependencyInjection;\n${originalEfCoreSource}`,
        );
        const efCoreNamespaceMutationViolations = await boundaryViolations(efCoreMutationRoot, "efcore");
        expect(
          efCoreNamespaceMutationViolations.some(
            (violation) =>
              violation.includes("ApplicationDbContext.cs") && violation.includes("Microsoft.Extensions.DependencyInjection"),
          ),
        ).toBe(true);
      } finally {
        await rm(efCoreMutationRoot, { recursive: true, force: true });
      }
    } finally {
      await rm(mutationRoot, { recursive: true, force: true });
    }
  }, 180_000);

  it("proves module boundaries for a relationship model, and rejects every selection that cannot hold it", async () => {
    for (const persistence of PERSISTENCE_OPTIONS) {
      for (const moduleIds of [["bootstrap"], MODULE_IDS] as const) {
        const label = `${persistence}/${moduleIds.join("+")}`;
        const outputRoot = await mkdtemp(join(tmpdir(), "ccg-dotnet-boundary-relationships-"));
        try {
          const generation = await runCli([
            "generate", relationshipModelPath, "--profile", profileId, "--option", `persistence=${persistence}`,
            ...moduleIds.flatMap((moduleId) => ["--module", moduleId]), "--output", outputRoot,
          ]);
          expect(generation.code, `${label}: ${generation.stderr}`).toBe(0);
          expect(await listFiles(outputRoot), `${label} inventory`).toHaveLength(
            EXPECTED_RELATIONSHIP_COUNTS[persistence][moduleIds.length === 1 ? "bootstrap" : "full"],
          );
          expect(await projectFiles(outputRoot), `${label} projects`).toEqual(projectPathsOf(MODULE_IDS));
          expect(await boundaryViolations(outputRoot, persistence), `${label} boundary violations`).toEqual([]);
        } finally {
          await rm(outputRoot, { recursive: true, force: true });
        }
      }

      for (const moduleId of MODULE_IDS.filter((candidate) => candidate !== "bootstrap")) {
        const partial = await runCli([
          "generate", relationshipModelPath, "--profile", profileId, "--option", `persistence=${persistence}`,
          "--module", moduleId, "--dry-run",
        ]);
        expect(partial.code, `${persistence}/${moduleId}: ${partial.stdout}`).toBe(1);
        expect(partial.stderr, `${persistence}/${moduleId}`).toContain("GEN001");
      }
    }
  }, 120_000);

  it("covers every module the profile declares", async () => {
    const profile = await readFile(join(repoRoot, "profiles", profileId, "profile.yaml"), "utf8");
    // Scoped to the `modules:` block rather than matched across the whole file.
    const modulesBlock = /^modules:$([\s\S]*?)(?=^\S|(?![\s\S]))/m.exec(profile)?.[1] ?? "";
    const declared = [...modulesBlock.matchAll(/^\s{2}-\sid:\s(\S+)$/gm)].map((match) => match[1]);

    expect(declared.length).toBeGreaterThan(0);
    expect(new Set(declared)).toEqual(new Set(MODULE_IDS));
  });
});
