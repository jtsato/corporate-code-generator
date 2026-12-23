import { describe, expect, it } from "vitest";

import type { GenerationRequest } from "@corporate-code-generator/core";

import { DotNetCleanArchitectureBootstrapArtifactProducer } from "../src/generation/DotNetCleanArchitectureBootstrapArtifactProducer.js";
import { DotNetCleanArchitectureBuildArtifactProducer } from "../src/generation/DotNetCleanArchitectureBuildArtifactProducer.js";
import { DotNetCleanArchitectureCoreArtifactProducer } from "../src/generation/DotNetCleanArchitectureCoreArtifactProducer.js";
import { DotNetCleanArchitectureInfraPersistenceArtifactProducer } from "../src/generation/DotNetCleanArchitectureInfraPersistenceArtifactProducer.js";
import { DotNetCleanArchitectureWebApiArtifactProducer } from "../src/generation/DotNetCleanArchitectureWebApiArtifactProducer.js";
import { persistenceOf } from "../src/options/PersistenceOption.js";
import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";

function requestWith(
  moduleIds: readonly string[] = ["build", "core"],
  languageVersion = "14",
  namespace: string | null = "io.github.jtsato.walletservice",
  persistence: "memory" | "efcore" = "memory",
): GenerationRequest {
  return {
    application: {
      schemaVersion: "1.0",
      name: "wallet-service",
      ...(namespace === null ? {} : { namespace }),
      entities: [
        {
          name: "Wallet",
          attributes: [
            { name: "id", type: "uuid", required: true, identifier: true },
            { name: "balance", type: "decimal", required: true, identifier: false },
          ],
        },
        {
          name: "Account",
          attributes: [{ name: "id", type: "uuid", required: true, identifier: true }],
        },
      ],
    },
    profile: {
      id: "dotnet-clean-architecture",
      version: "0.1.0",
      technology: { language: "csharp", languageVersion, framework: "aspnetcore" },
    },
    modules: moduleIds.map((id) => ({ id, requires: [] })),
    options: new Map([["persistence", persistence]]),
  } as unknown as GenerationRequest;
}

describe("dotnet clean architecture artifact producers", () => {
  it("declares the expected profile and module identifiers", () => {
    const build = new DotNetCleanArchitectureBuildArtifactProducer();
    const core = new DotNetCleanArchitectureCoreArtifactProducer();
    const infra = new DotNetCleanArchitectureInfraPersistenceArtifactProducer();
    const webApi = new DotNetCleanArchitectureWebApiArtifactProducer();

    expect([new DotNetCleanArchitectureBootstrapArtifactProducer().profileId, new DotNetCleanArchitectureBootstrapArtifactProducer().moduleId])
      .toEqual(["dotnet-clean-architecture", "bootstrap"]);
    expect([infra.profileId, infra.moduleId]).toEqual(["dotnet-clean-architecture", "infra-persistence"]);
    expect([webApi.profileId, webApi.moduleId]).toEqual(["dotnet-clean-architecture", "web-api"]);
    expect([build.profileId, build.moduleId]).toEqual(["dotnet-clean-architecture", "build"]);
    expect([core.profileId, core.moduleId]).toEqual(["dotnet-clean-architecture", "core"]);
  });

  it("produces the build artifacts in order, naming the solution after the application", () => {
    const invocations = new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith());

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["build-global-json", {}],
      ["build-directory-build-props", {}],
      ["build-directory-packages-props", {}],
      ["build-nuget-config", {}],
      ["build-solution", { solutionName: "wallet-service" }],
      ["build-gitignore", {}],
      ["build-readme", {}],
      ["build-dockerfile", {}],
      ["build-dockerignore", {}],
      ["build-docker-compose", {}],
    ]);
  });

  it("derives the README from the selected modules and transformed HTTP names", () => {
    const invocations = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "web-api"]),
    );
    const readme = invocations.find((invocation) => invocation.templateId === "build-readme");

    expect(readme?.model).toMatchObject({
      applicationName: "wallet-service",
      solutionFile: "wallet-service.slnx",
      sdkVersion: "10.0.115",
      targetFramework: "net10.0",
      modules: [
        { id: "build" },
        { id: "core" },
        { id: "web-api", dependsOn: ["core"] },
      ],
      api: {
        entities: expect.arrayContaining([expect.objectContaining({
          name: "Wallet",
          endpoints: expect.arrayContaining([
            expect.objectContaining({ operationName: "GetWalletPage", method: "GET", path: "/wallets" }),
            expect.objectContaining({ operationName: "GetWalletById", method: "GET", path: "/wallets/{id}" }),
          ]),
        })]),
      },
    });
    expect(readme?.model).not.toHaveProperty("persistence");
    expect(readme?.model).not.toHaveProperty("host");
  });

  it("gives the build templates the platform values, the profile's language version and the solution", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith());

    expect(invocation?.model).toEqual({
      sdkVersion: "10.0.115",
      sdkRollForward: "latestFeature",
      sdkAllowPrerelease: false,
      targetFramework: "net10.0",
      languageVersion: "14",
      testRunner: "Microsoft.Testing.Platform",
      nugetSource: { key: "nuget.org", url: "https://api.nuget.org/v3/index.json" },
      nugetAudit: {
        enabled: true,
        mode: "all",
        level: "low",
        pipelineProperty: "AuditPipeline",
        warningCodes: ["NU1900", "NU1901", "NU1902", "NU1903", "NU1904", "NU1905"],
        errorCodes: ["NU1900", "NU1903", "NU1904", "NU1905"],
      },
      packageVersions: [
        { id: "Microsoft.AspNetCore.Mvc.Testing", version: "10.0.16" },
        { id: "Microsoft.AspNetCore.OpenApi", version: "10.0.16" },
        { id: "Microsoft.AspNetCore.TestHost", version: "10.0.16" },
        { id: "xunit.v3", version: "4.0.4" },
      ],
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Core/Core.csproj"] },
        { name: "/src/test/", projects: ["src/test/UnitTest.Core/UnitTest.Core.csproj"] },
      ],
    });
  });

  it("prepares deterministic container models from production projects and the transformed application", () => {
    const invocations = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "infra-persistence", "web-api", "bootstrap"]),
    );
    const dockerfile = invocations.find((invocation) => invocation.templateId === "build-dockerfile");
    const compose = invocations.find((invocation) => invocation.templateId === "build-docker-compose");

    expect(dockerfile?.model).toMatchObject({
      builderImage: "mcr.microsoft.com/dotnet/sdk:10.0-alpine",
      runtimeImage: "mcr.microsoft.com/dotnet/aspnet:10.0-alpine",
      buildWorkingDirectory: "/src",
      applicationSourceDirectory: "src/main",
      applicationDestinationDirectory: "src/main",
      buildFileCopies: ["global.json", "Directory.Build.props", "Directory.Packages.props", "nuget.config"],
      projectCopies: [
        { source: "src/main/Bootstrap/Bootstrap.csproj", destination: "src/main/Bootstrap/" },
        { source: "src/main/Core/Core.csproj", destination: "src/main/Core/" },
        { source: "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj", destination: "src/main/EntryPoint.WebApi/" },
        { source: "src/main/Infra.Persistence/Infra.Persistence.csproj", destination: "src/main/Infra.Persistence/" },
      ],
      restoreCommand: "dotnet restore src/main/Bootstrap/Bootstrap.csproj -p:AuditPipeline=true",
      publishCommand: "dotnet publish src/main/Bootstrap/Bootstrap.csproj --configuration Release --no-restore --output /app/publish",
      runtimeUserSetupCommand: "addgroup -S -g 10001 codegen && adduser -S -D -H -u 10001 -G codegen codegen",
      runtimeUserId: 10001,
      runtimeGroupId: 10001,
      serverPort: 8080,
      healthcheckUrl: "http://localhost:8080/health-check/ready",
      healthcheckCommand: "wget --quiet --spider http://localhost:8080/health-check/ready || exit 1",
      entrypointCommand: "dotnet",
      entrypointAssembly: "Io.Github.Jtsato.Walletservice.Bootstrap.dll",
    });
    expect(compose?.model).toEqual({
      serviceName: "app",
      buildContext: ".",
      dockerfile: "Dockerfile",
      imageName: "wallet-service",
      imageTag: "0.1.0",
      hostPort: 8080,
      containerPort: 8080,
      restartPolicy: "unless-stopped",
    });
  });

  it.each(["memory", "efcore"] as const)("tests the configuration the workflow builds, because --no-build runs no test of another one: %s", (persistence) => {
    const workflow = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "infra-persistence", "web-api", "bootstrap"], undefined, undefined, persistence),
    ).find(({ templateId }) => templateId.startsWith("build-github-actions-dotnet-ci"))?.model as Readonly<Record<"buildCommand" | "testCommand", string>>;
    const configurationOf = (command: string): string | undefined => / --configuration (\S+)/.exec(command)?.[1];

    expect(configurationOf(workflow.buildCommand)).toBe("Release");
    expect(configurationOf(workflow.testCommand)).toBe(configurationOf(workflow.buildCommand));
  });

  it("prepares the pinned CI workflow only for an executable build and bootstrap selection", () => {
    const invocations = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "infra-persistence", "web-api", "bootstrap"]),
    );
    const workflow = invocations.find((invocation) => invocation.templateId === "build-github-actions-dotnet-ci");

    expect(workflow?.model).toEqual({
      checkoutActionRef: "actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6.1.0",
      setupDotnetActionRef: "actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0",
      globalJsonFile: "global.json",
      solutionFile: "wallet-service.slnx",
      restoreCommand: "dotnet restore wallet-service.slnx -p:AuditPipeline=true",
      buildCommand: "dotnet build wallet-service.slnx --no-restore --configuration Release -p:AuditPipeline=true",
      testCommand: "dotnet test --solution wallet-service.slnx --no-build --no-restore --no-ansi --configuration Release",
      containerBuildCommand: "docker build -t wallet-service:ci .",
      containerRunCommand: "docker run --rm -d --name wallet-service-ci -p 127.0.0.1:8080:8080 wallet-service:ci",
      containerName: "wallet-service-ci",
      containerPort: 8080,
      readinessUrl: "http://127.0.0.1:8080/health-check/ready",
      pollAttempts: 30,
      pollDelaySeconds: 2,
      environment: [
        { name: "DOTNET_CLI_TELEMETRY_OPTOUT", value: "1" },
        { name: "DOTNET_CLI_UI_LANGUAGE", value: "en" },
        { name: "DOTNET_NOLOGO", value: "1" },
        { name: "MSBUILDDISABLENODEREUSE", value: "1" },
        { name: "TESTINGPLATFORM_TELEMETRY_OPTOUT", value: "1" },
      ],
    });
    expect(invocations.map((invocation) => invocation.templateId)).toContain("build-github-actions-dotnet-ci");
    expect(new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith(["bootstrap"])))
      .not.toEqual(expect.arrayContaining([expect.objectContaining({ templateId: "build-github-actions-dotnet-ci" })]));
  });

  it("does not document the container for partial selections", () => {
    const invocations = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core"]),
    );
    const readme = invocations.find((invocation) => invocation.templateId === "build-readme");

    expect(readme?.model).not.toHaveProperty("container");
    expect(invocations.map((invocation) => invocation.templateId)).toEqual([
      "build-global-json",
      "build-directory-build-props",
      "build-directory-packages-props",
      "build-nuget-config",
      "build-solution",
      "build-gitignore",
      "build-readme",
      "build-dockerfile",
      "build-dockerignore",
      "build-docker-compose",
    ]);
  });

  it("selects the relational persistence templates without changing the module contract", () => {
    const request = requestWith(["build", "core", "infra-persistence", "web-api", "bootstrap"], "14", "io.github.jtsato.walletservice", "efcore");
    const build = new DotNetCleanArchitectureBuildArtifactProducer().produce(request);
    const infra = new DotNetCleanArchitectureInfraPersistenceArtifactProducer().produce(request);
    const bootstrap = new DotNetCleanArchitectureBootstrapArtifactProducer().produce(request);

    expect(build.map((invocation) => invocation.templateId)).toEqual(expect.arrayContaining([
      "build-docker-compose-efcore",
      "build-github-actions-dotnet-ci-efcore",
    ]));
    expect(infra.map((invocation) => invocation.templateId)).toEqual(expect.arrayContaining([
      "infra-persistence-efcore-project",
      "infra-persistence-efcore-db-context",
      "infra-persistence-efcore-repository",
      "infra-persistence-efcore-test-database",
    ]));
    expect(bootstrap.map((invocation) => invocation.templateId)).toEqual(expect.arrayContaining([
      "bootstrap-program-efcore",
      "bootstrap-infra-persistence-registrations-efcore",
      "bootstrap-efcore-web-application-factory",
      "bootstrap-composition-root-test-efcore",
    ]));
    expect(bootstrap.find((invocation) => invocation.templateId === "bootstrap-program-efcore")?.model).toMatchObject({
      coreRegistrations: expect.arrayContaining([expect.objectContaining({ method: "AddScoped" })]),
    });
    expect(persistenceOf(request)).toBe("efcore");

    const infraRepository = infra.find((invocation) => invocation.templateId === "infra-persistence-efcore-repository")?.model as {
      efCoreDbContextNamespace?: string;
      efCoreDbContextType?: string;
    };
    expect(infraRepository?.efCoreDbContextNamespace).toBe("Io.Github.Jtsato.Walletservice.Infra.Persistence.Database");
    expect(infraRepository?.efCoreDbContextType).toBe("ApplicationDbContext");
  });

  it("keeps the memory repository invocation model free of EF Core context fields", () => {
    const request = requestWith(["build", "core", "infra-persistence", "web-api", "bootstrap"]);
    const infra = new DotNetCleanArchitectureInfraPersistenceArtifactProducer().produce(request);

    const repository = infra.find((invocation) => invocation.templateId === "infra-persistence-repository")?.model as {
      efCoreDbContextNamespace?: string;
      efCoreDbContextType?: string;
      repositoryFactory?: string;
    };
    expect(repository?.efCoreDbContextNamespace).toBeUndefined();
    expect(repository?.efCoreDbContextType).toBeUndefined();
    expect(repository?.repositoryFactory).toBeUndefined();
  });

  it("rejects an unresolved persistence option instead of silently selecting a provider", () => {
    expect(() => persistenceOf({ options: new Map() } as unknown as GenerationRequest)).toThrow(
      "dotnet generation requires a resolved 'persistence' option",
    );
  });

  it("lists the persistence projects in the solution when infra-persistence is selected", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "infra-persistence"]),
    );

    expect(invocation?.model).toMatchObject({
      folders: [
        { name: "/src/", projects: [] },
        {
          name: "/src/main/",
          projects: ["src/main/Core/Core.csproj", "src/main/Infra.Persistence/Infra.Persistence.csproj"],
        },
        {
          name: "/src/test/",
          projects: [
            "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
            "src/test/UnitTest.Core/UnitTest.Core.csproj",
          ],
        },
      ],
    });
  });

  it("takes the language version from the profile", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith(["build"], "15"));

    expect(invocation?.model).toMatchObject({ languageVersion: "15", folders: [] });
  });

  it("produces the projects, the exception contract and the files of every entity, in order", () => {
    const invocations = new DotNetCleanArchitectureCoreArtifactProducer().produce(requestWith());
    const perEntity = (featureName: string, typeName: string, testsOnly = false): [string, object][] => {
      const entityFiles: [string, string][] = [
        ["core-domain-model", typeName],
        ["core-create-command", `Create${typeName}Command`],
        ["core-create-command-validator", `Create${typeName}CommandValidator`],
        ["core-get-by-id-query", `Get${typeName}ByIdQuery`],
        ["core-get-by-id-query-validator", `Get${typeName}ByIdQueryValidator`],
        ["core-create-gateway", `ICreate${typeName}Gateway`],
        ["core-get-by-id-gateway", `IGet${typeName}ByIdGateway`],
        ["core-create-use-case-interface", `ICreate${typeName}UseCase`],
        ["core-create-use-case", `Create${typeName}UseCase`],
        ["core-get-by-id-use-case-interface", `IGet${typeName}ByIdUseCase`],
        ["core-get-by-id-use-case", `Get${typeName}ByIdUseCase`],
        ["core-get-page-query", `Get${typeName}PageQuery`],
        ["core-get-page-query-validator", `Get${typeName}PageQueryValidator`],
        ["core-get-page-gateway", `IGet${typeName}PageGateway`],
        ["core-get-page-use-case-interface", `IGet${typeName}PageUseCase`],
        ["core-get-page-use-case", `Get${typeName}PageUseCase`],
        ["core-update-command", `Update${typeName}Command`],
        ["core-update-command-validator", `Update${typeName}CommandValidator`],
        ["core-update-gateway", `IUpdate${typeName}Gateway`],
        ["core-update-use-case-interface", `IUpdate${typeName}UseCase`],
        ["core-update-use-case", `Update${typeName}UseCase`],
        ["core-patch-command", `Patch${typeName}Command`],
        ["core-patch-command-validator", `Patch${typeName}CommandValidator`],
        ["core-patch-use-case-interface", `IPatch${typeName}UseCase`],
        ["core-patch-use-case", `Patch${typeName}UseCase`],
        ["core-delete-command", `Delete${typeName}Command`],
        ["core-delete-command-validator", `Delete${typeName}CommandValidator`],
        ["core-delete-gateway", `IDelete${typeName}Gateway`],
        ["core-delete-use-case-interface", `IDelete${typeName}UseCase`],
        ["core-delete-use-case", `Delete${typeName}UseCase`],
        ["core-tombstone-model", typeName],
        ["core-restore-command", `Restore${typeName}Command`],
        ["core-restore-command-validator", `Restore${typeName}CommandValidator`],
        ["core-restore-gateway", `IRestore${typeName}Gateway`],
        ["core-restore-use-case-interface", `IRestore${typeName}UseCase`],
        ["core-restore-use-case", `Restore${typeName}UseCase`],
        ["core-get-deleted-by-id-query", `GetDeleted${typeName}ByIdQuery`],
        ["core-get-deleted-by-id-query-validator", `GetDeleted${typeName}ByIdQueryValidator`],
        ["core-get-deleted-by-id-gateway", `IGetDeleted${typeName}ByIdGateway`],
        ["core-get-deleted-by-id-use-case-interface", `IGetDeleted${typeName}ByIdUseCase`],
        ["core-get-deleted-by-id-use-case", `GetDeleted${typeName}ByIdUseCase`],
        ["core-get-deleted-page-query", `GetDeleted${typeName}PageQuery`],
        ["core-get-deleted-page-query-validator", `GetDeleted${typeName}PageQueryValidator`],
        ["core-get-deleted-page-gateway", `IGetDeleted${typeName}PageGateway`],
        ["core-get-deleted-page-use-case-interface", `IGetDeleted${typeName}PageUseCase`],
        ["core-get-deleted-page-use-case", `GetDeleted${typeName}PageUseCase`],
      ];
      const testFiles: [string, string][] = [
        ["core-create-use-case-test", `Create${typeName}UseCaseTests`],
        ["core-get-by-id-use-case-test", `Get${typeName}ByIdUseCaseTests`],
        ["core-get-page-use-case-test", `Get${typeName}PageUseCaseTests`],
        ["core-update-use-case-test", `Update${typeName}UseCaseTests`],
        ["core-patch-use-case-test", `Patch${typeName}UseCaseTests`],
        ["core-delete-use-case-test", `Delete${typeName}UseCaseTests`],
        ["core-restore-use-case-test", `Restore${typeName}UseCaseTests`],
        ["core-get-deleted-by-id-use-case-test", `GetDeleted${typeName}ByIdUseCaseTests`],
        ["core-get-deleted-page-use-case-test", `GetDeleted${typeName}PageUseCaseTests`],
      ];

      return (testsOnly ? testFiles : entityFiles).map(([id, className]) => [id, { featureName, className }]);
    };

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["core-project", {}],
      ["core-exception", {}],
      ["core-field-violation", {}],
      ["core-validation-exception", {}],
      ["core-not-found-exception", {}],
      ["core-conflict-exception", {}],
      ["core-page-request", {}],
      ["core-page-result", {}],
      ["core-sort-direction", {}],
      ["core-sort-order", {}],
      ["core-filter-operator", {}],
      ["core-filter-condition", {}],
      ["core-filter-expression", {}],
      ...perEntity("Wallets", "Wallet"),
      ...perEntity("Accounts", "Account"),
      ["core-unit-test-project", {}],
      ["core-conflict-exception-test", {}],
      ["core-page-request-test", {}],
      ["core-page-result-test", {}],
      ...perEntity("Wallets", "Wallet", true),
      ...perEntity("Accounts", "Account", true),
    ]);
    expect(invocations).toHaveLength(6 + 7 + 92 + 1 + 3 + 18);
  });

  it("gives the Core templates their namespaces, names and values", () => {
    const invocations = new DotNetCleanArchitectureCoreArtifactProducer().produce(requestWith());
    const model = (templateId: string, index = 0): unknown =>
      invocations.filter((invocation) => invocation.templateId === templateId)[index]?.model;

    expect(model("core-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.Core",
      assemblyName: "Io.Github.Jtsato.Walletservice.Core",
    });
    expect(model("core-exception")).toEqual({
      namespace: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
      validationMessageKey: "common.error.invalid-request",
      validationDefaultMessage: "Invalid request.",
    });
    expect(model("core-domain-model")).toMatchObject({
      namespace: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models",
      properties: [
        { name: "Id", type: "Guid", modifiers: "public required" },
        { name: "Balance", type: "decimal", modifiers: "public required" },
      ],
    });
    expect(model("core-create-use-case", 1)).toMatchObject({
      typeName: "Account",
      namespaces: { useCases: "Io.Github.Jtsato.Walletservice.Core.Domains.Accounts.UseCases" },
      names: { createUseCase: "CreateAccountUseCase" },
    });
    const sharedCore = {
      namespaces: {
        exceptions: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
        paging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        filters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        unitTestPaging: "Io.Github.Jtsato.Walletservice.UnitTest.Core.Commons.Paging",
        unitTestExceptions: "Io.Github.Jtsato.Walletservice.UnitTest.Core.Commons.Exceptions",
      },
      timeNamespace: "Io.Github.Jtsato.Walletservice.Core.Commons.Time",
      clockTypeName: "IClock",
      paging: {
        defaultPage: 0,
        defaultSize: 20,
        maxSize: 100,
        pageInvalid: { field: "page", key: "common.paging.page.invalid", message: "Page index must be greater than or equal to zero." },
        sizeInvalid: { field: "size", key: "common.paging.size.invalid", message: "Page size must be greater than zero." },
        sizeTooLarge: { field: "size", key: "common.paging.size.too-large", message: "Page size must be less than or equal to 100." },
      },
      filterOperators: [
        "Equal",
        "NotEqual",
        "GreaterThan",
        "GreaterThanOrEqual",
        "LessThan",
        "LessThanOrEqual",
        "Contains",
        "StartsWith",
        "EndsWith",
        "In",
        "IsNull",
        "IsNotNull",
      ],
      sortDirections: ["Ascending", "Descending"],
    };

    for (const templateId of [
      "core-page-request",
      "core-page-result",
      "core-sort-direction",
      "core-sort-order",
      "core-filter-operator",
      "core-filter-condition",
      "core-filter-expression",
      "core-conflict-exception-test",
      "core-page-request-test",
      "core-page-result-test",
    ]) {
      expect(model(templateId), templateId).toEqual(sharedCore);
    }

    expect(model("core-get-page-use-case", 1)).toMatchObject({
      typeName: "Account",
      namespaces: {
        commonsPaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        commonsFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
      },
      names: { getPageUseCase: "GetAccountPageUseCase", getPageQueryValidator: "GetAccountPageQueryValidator" },
      page: { filterFieldNamesLiteral: "\"id\"" },
    });
    expect(model("core-unit-test-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.UnitTest.Core",
      assemblyName: "Io.Github.Jtsato.Walletservice.UnitTest.Core",
      packageReferences: ["xunit.v3"],
      projectReferences: ["../../main/Core/Core.csproj"],
    });
  });

  it("produces the persistence projects and the files of every entity, in order", () => {
    const invocations = new DotNetCleanArchitectureInfraPersistenceArtifactProducer().produce(requestWith());
    const infraFiles = (featureName: string, typeName: string): [string, object][] => [
      ["infra-persistence-entity", { featureName, className: `${typeName}Entity` }],
      ["infra-persistence-mapper", { featureName, className: `${typeName}Mapper` }],
      ["infra-persistence-repository", { featureName, className: `${typeName}Repository` }],
      ["infra-persistence-create-provider", { featureName, className: `Create${typeName}Provider` }],
      ["infra-persistence-get-by-id-provider", { featureName, className: `Get${typeName}ByIdProvider` }],
      ["infra-persistence-get-page-provider", { featureName, className: `Get${typeName}PageProvider` }],
      ["infra-persistence-update-provider", { featureName, className: `Update${typeName}Provider` }],
      ["infra-persistence-delete-provider", { featureName, className: `Delete${typeName}Provider` }],
      ["infra-persistence-restore-provider", { featureName, className: `Restore${typeName}Provider` }],
      ["infra-persistence-get-deleted-by-id-provider", { featureName, className: `GetDeleted${typeName}ByIdProvider` }],
      ["infra-persistence-get-deleted-page-provider", { featureName, className: `GetDeleted${typeName}PageProvider` }],
    ];
    const testFiles = (featureName: string, typeName: string): [string, object][] => [
      ["infra-persistence-create-provider-test", { featureName, className: `Create${typeName}ProviderTests` }],
      ["infra-persistence-get-by-id-provider-test", { featureName, className: `Get${typeName}ByIdProviderTests` }],
      ["infra-persistence-get-page-provider-test", { featureName, className: `Get${typeName}PageProviderTests` }],
      ["infra-persistence-update-provider-test", { featureName, className: `Update${typeName}ProviderTests` }],
      ["infra-persistence-delete-provider-test", { featureName, className: `Delete${typeName}ProviderTests` }],
      ["infra-persistence-restore-provider-test", { featureName, className: `Restore${typeName}ProviderTests` }],
      ["infra-persistence-get-deleted-by-id-provider-test", { featureName, className: `GetDeleted${typeName}ByIdProviderTests` }],
      ["infra-persistence-get-deleted-page-provider-test", { featureName, className: `GetDeleted${typeName}PageProviderTests` }],
    ];

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["infra-persistence-project", {}],
      ["infra-persistence-in-memory-filter", {}],
      ["infra-persistence-in-memory-sort", {}],
      ...infraFiles("Wallets", "Wallet"),
      ...infraFiles("Accounts", "Account"),
      ["infra-persistence-integration-test-project", {}],
      ["infra-persistence-in-memory-filter-test", {}],
      ["infra-persistence-in-memory-sort-test", {}],
      ...testFiles("Wallets", "Wallet"),
      ...testFiles("Accounts", "Account"),
    ]);
    expect(invocations).toHaveLength(1 + 2 + 22 + 1 + 2 + 16);
  });

  it("gives the persistence templates their projects, namespaces, names and values", () => {
    const invocations = new DotNetCleanArchitectureInfraPersistenceArtifactProducer().produce(requestWith());
    const model = (templateId: string, index = 0): unknown =>
      invocations.filter((invocation) => invocation.templateId === templateId)[index]?.model;

    expect(model("infra-persistence-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.Infra.Persistence",
      assemblyName: "Io.Github.Jtsato.Walletservice.Infra.Persistence",
      projectReferences: ["../Core/Core.csproj"],
    });
    expect(model("infra-persistence-integration-test-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence",
      assemblyName: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence",
      packageReferences: ["xunit.v3"],
      projectReferences: ["../../main/Infra.Persistence/Infra.Persistence.csproj"],
    });
    const sharedInfra = {
      namespaces: {
        coreFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        filters: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Filters",
        testFilters: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons.Filters",
        corePaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        sorting: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Sorting",
        testSorting: "Io.Github.Jtsato.Walletservice.IntegrationTest.Infra.Persistence.Commons.Sorting",
      },
    };

    expect(model("infra-persistence-in-memory-filter")).toEqual(sharedInfra);
    expect(model("infra-persistence-in-memory-filter-test")).toEqual(sharedInfra);
    expect(model("infra-persistence-in-memory-sort")).toEqual(sharedInfra);
    expect(model("infra-persistence-in-memory-sort-test")).toEqual(sharedInfra);
    expect(model("infra-persistence-get-page-provider", 1)).toMatchObject({
      typeName: "Account",
      names: { getPageProvider: "GetAccountPageProvider", getPageGateway: "IGetAccountPageGateway" },
      namespaces: { persistenceCommonsFilters: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Commons.Filters" },
    });
    expect(model("infra-persistence-repository", 1)).toMatchObject({
      typeName: "Account",
      names: { repository: "AccountRepository", persistenceEntity: "AccountEntity" },
      namespaces: {
        persistenceRepositories: "Io.Github.Jtsato.Walletservice.Infra.Persistence.Domains.Accounts.Repositories",
      },
      identifier: { type: "Guid", entityValue: "entity.Id" },
      alreadyExistsMessage: "Account already exists.",
    });
  });

  it("lists the web API projects in the solution when web-api is selected", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "core", "web-api"]),
    );

    expect(invocation?.model).toMatchObject({
      folders: [
        { name: "/src/", projects: [] },
        {
          name: "/src/main/",
          projects: ["src/main/Core/Core.csproj", "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj"],
        },
        {
          name: "/src/test/",
          projects: [
            "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
            "src/test/UnitTest.Core/UnitTest.Core.csproj",
          ],
        },
      ],
    });
  });

  it("produces the web API projects, the shared files and the files of every entity, in order", () => {
    const invocations = new DotNetCleanArchitectureWebApiArtifactProducer().produce(requestWith());
    const webApiFiles = (featureName: string, typeName: string): [string, object][] => [
      ["web-api-create-request", { featureName, className: `Create${typeName}Request` }],
      ["web-api-update-request", { featureName, className: `Update${typeName}Request` }],
      ["web-api-patch-request", { featureName, className: `Patch${typeName}Request` }],
      ["web-api-response", { featureName, className: `${typeName}Response` }],
      ["web-api-presenter", { featureName, className: `${typeName}Presenter` }],
      ["web-api-endpoints", { featureName, className: `${typeName}Endpoints` }],
      ["web-api-page-response", { featureName, className: `${typeName}PageResponse` }],
      ["web-api-tombstone-response", { featureName, className: `${typeName}TombstoneResponse` }],
      ["web-api-tombstone-page-response", { featureName, className: `${typeName}TombstonePageResponse` }],
    ];
    const testFiles = (featureName: string, typeName: string): [string, object][] => [
      ["web-api-create-endpoint-test", { featureName, className: `Create${typeName}EndpointTests` }],
      ["web-api-get-by-id-endpoint-test", { featureName, className: `Get${typeName}ByIdEndpointTests` }],
      ["web-api-get-page-endpoint-test", { featureName, className: `Get${typeName}PageEndpointTests` }],
      ["web-api-update-endpoint-test", { featureName, className: `Update${typeName}EndpointTests` }],
      ["web-api-patch-endpoint-test", { featureName, className: `Patch${typeName}EndpointTests` }],
      ["web-api-delete-endpoint-test", { featureName, className: `Delete${typeName}EndpointTests` }],
      ["web-api-endpoint-gateway-fake", { featureName, className: `Fake${typeName}Gateway` }],
    ];

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["web-api-project", {}],
      ["web-api-response-status", {}],
      ["web-api-response-status-field", {}],
      ["web-api-exception-handler", {}],
      ["web-api-invariant-text", {}],
      ["web-api-date-time-offset-json-converter", {}],
      ["web-api-registrations", {}],
      ["web-api-filter-value-kind", {}],
      ["web-api-filter-field-definition", {}],
      ["web-api-filter-parser", {}],
      ["web-api-sort-parser", {}],
      ["web-api-locale-negotiation", {}],
      ["web-api-message-catalog", {}],
      ...webApiFiles("Wallets", "Wallet"),
      ...webApiFiles("Accounts", "Account"),
      ["web-api-integration-test-project", {}],
      ["web-api-test-host", {}],
      ["web-api-health-endpoint-test", {}],
      ["web-api-exception-handler-test", {}],
      ["web-api-date-time-offset-json-converter-test", {}],
      ["web-api-locale-negotiation-test", {}],
      ["web-api-message-catalog-test", {}],
      ...testFiles("Wallets", "Wallet"),
      ...testFiles("Accounts", "Account"),
    ]);
    expect(invocations).toHaveLength(1 + 9 + 3 + 18 + 1 + 6 + 14);
  });

  it("gives the web API templates their projects, namespaces, names and values", () => {
    const invocations = new DotNetCleanArchitectureWebApiArtifactProducer().produce(requestWith());
    const model = (templateId: string, index = 0): unknown =>
      invocations.filter((invocation) => invocation.templateId === templateId)[index]?.model;

    expect(model("web-api-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi",
      assemblyName: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi",
      frameworkReferences: ["Microsoft.AspNetCore.App"],
      projectReferences: ["../Core/Core.csproj"],
    });
    expect(model("web-api-integration-test-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi",
      assemblyName: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi",
      packageReferences: ["Microsoft.AspNetCore.TestHost", "xunit.v3"],
      projectReferences: ["../../main/EntryPoint.WebApi/EntryPoint.WebApi.csproj"],
    });

    const shared = {
      namespaces: {
        coreExceptions: "Io.Github.Jtsato.Walletservice.Core.Commons.Exceptions",
        commons: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons",
        models: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Models",
        exceptions: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Exceptions",
        presenters: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Presenters",
        testCommons: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons",
        testExceptions: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Exceptions",
        testPresenters: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Presenters",
        coreFilters: "Io.Github.Jtsato.Walletservice.Core.Commons.Filters",
        corePaging: "Io.Github.Jtsato.Walletservice.Core.Commons.Paging",
        localization: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Localization",
        testLocalization: "Io.Github.Jtsato.Walletservice.IntegrationTest.EntryPoint.WebApi.Commons.Localization",
      },
      localization: expect.objectContaining({ defaultLocale: "en", testLocale: "pt-BR" }),
      internalServerErrorMessageKey: "common.error.internal-server-error",
      invalidValueMessageKey: "common.error.invalid-value",
      invalidValueMessage: "Invalid value.",
      internalServerErrorMessage: "Internal server error.",
      unhandledExceptionLogMessage: "Unhandled exception.",
      corsAllowedOriginsConfigurationKey: "Cors:AllowedOrigins",
      registrationsUsings: [
        "System.Text.Json.Serialization",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons.Exceptions",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Accounts.EntryPoints",
        "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Wallets.EntryPoints",
        "Microsoft.AspNetCore.Builder",
        "Microsoft.AspNetCore.Http",
        "Microsoft.AspNetCore.Routing",
        "Microsoft.Extensions.Configuration",
        "Microsoft.Extensions.DependencyInjection",
      ],
      endpointMapMethods: ["MapWalletEndpoints", "MapAccountEndpoints"],
      healthLivePath: "/health-check/live",
      healthReadyPath: "/health-check/ready",
      healthTestUsings: ["Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Commons", "Xunit"],
      filterParser: expect.objectContaining({
        valueKinds: ["String", "Boolean", "Int32", "Int64", "Decimal", "Uuid", "Date", "DateTime"],
      }),
      sortParser: expect.objectContaining({
        directions: [
          { alias: "asc", direction: "Ascending" },
          { alias: "desc", direction: "Descending" },
        ],
      }),
    };

    for (const templateId of [
      "web-api-registrations",
      "web-api-response-status",
      "web-api-response-status-field",
      "web-api-exception-handler",
      "web-api-invariant-text",
      "web-api-date-time-offset-json-converter",
      "web-api-filter-value-kind",
      "web-api-filter-field-definition",
      "web-api-filter-parser",
      "web-api-sort-parser",
      "web-api-test-host",
      "web-api-health-endpoint-test",
      "web-api-exception-handler-test",
      "web-api-date-time-offset-json-converter-test",
      "web-api-locale-negotiation",
      "web-api-message-catalog",
      "web-api-locale-negotiation-test",
      "web-api-message-catalog-test",
    ]) {
      expect(model(templateId), templateId).toEqual(shared);
    }

    const parser = (model("web-api-filter-parser") as { filterParser: { aliases: unknown[]; messages: unknown } }).filterParser;
    expect(parser.aliases).toHaveLength(12);
    expect(parser.messages).toMatchObject({
      formatInvalid: { key: "common.rest.filter.format.invalid", message: "Filter format is invalid." },
      valueInvalid: { key: "common.rest.filter.value.invalid", message: "Filter value is invalid." },
    });
    const sortParser = (model("web-api-sort-parser") as { sortParser: { messages: unknown } }).sortParser;
    expect(sortParser.messages).toMatchObject({
      formatInvalid: { key: "common.rest.sort.format.invalid", message: "Sort format is invalid." },
      directionUnsupported: { key: "common.rest.sort.direction.unsupported", message: "Unsupported sort direction." },
    });
    expect(model("web-api-page-response", 1)).toMatchObject({
      typeName: "Account",
      names: { pageResponse: "AccountPageResponse", response: "AccountResponse" },
      namespaces: { webApiModels: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Accounts.Models" },
    });
    expect(model("web-api-get-page-endpoint-test", 0)).toMatchObject({
      names: { getPageEndpointTests: "GetWalletPageEndpointTests" },
      web: { getPageOperationName: "GetWalletPage", samplePageBody: expect.stringContaining("\"items\":[") },
    });
    expect(model("web-api-endpoints", 1)).toMatchObject({
      typeName: "Account",
      names: { endpoints: "AccountEndpoints", createRequest: "CreateAccountRequest" },
      namespaces: { webApiEntryPoints: "Io.Github.Jtsato.Walletservice.EntryPoint.WebApi.Domains.Accounts.EntryPoints" },
      web: { route: "/accounts", mapMethodName: "MapAccountEndpoints" },
    });
  });

  it("produces the Bootstrap project, its files, its test project and its tests, in order", () => {
    const invocations = new DotNetCleanArchitectureBootstrapArtifactProducer().produce(requestWith());

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["bootstrap-project", {}],
      ["bootstrap-program", {}],
      ["bootstrap-appsettings", {}],
      ["bootstrap-appsettings-development", {}],
      ["bootstrap-core-registrations", {}],
      ["bootstrap-infra-persistence-registrations", {}],
      ["bootstrap-integration-test-project", {}],
      ["bootstrap-composition-root-test", {}],
      ["bootstrap-open-api-document-test", {}],
    ]);
  });

  it("gives the Bootstrap templates their projects, packages and shared model", () => {
    const invocations = new DotNetCleanArchitectureBootstrapArtifactProducer().produce(requestWith());
    const model = (templateId: string): unknown =>
      invocations.find((invocation) => invocation.templateId === templateId)?.model;

    expect(model("bootstrap-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.Bootstrap",
      assemblyName: "Io.Github.Jtsato.Walletservice.Bootstrap",
      packageReferences: ["Microsoft.AspNetCore.OpenApi"],
      projectReferences: [
        "../Core/Core.csproj",
        "../EntryPoint.WebApi/EntryPoint.WebApi.csproj",
        "../Infra.Persistence/Infra.Persistence.csproj",
      ],
    });
    expect(model("bootstrap-integration-test-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap",
      assemblyName: "Io.Github.Jtsato.Walletservice.IntegrationTest.Bootstrap",
      packageReferences: ["Microsoft.AspNetCore.Mvc.Testing", "xunit.v3"],
      projectReferences: ["../../main/Bootstrap/Bootstrap.csproj"],
    });

    const shared = model("bootstrap-program");
    expect(shared).toMatchObject({
      rootNamespace: "Io.Github.Jtsato.Walletservice.Bootstrap",
      coreRegistrations: expect.arrayContaining([{ method: "AddSingleton", typeArguments: "ICreateAccountUseCase, CreateAccountUseCase" }]),
    });
    for (const templateId of [
      "bootstrap-appsettings",
      "bootstrap-appsettings-development",
      "bootstrap-core-registrations",
      "bootstrap-infra-persistence-registrations",
      "bootstrap-composition-root-test",
      "bootstrap-open-api-document-test",
    ]) {
      expect(model(templateId), templateId).toBe(shared);
    }
  });

  it("lists the Bootstrap projects in the solution when bootstrap is selected", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(
      requestWith(["build", "bootstrap"]),
    );

    expect(invocation?.model).toMatchObject({
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Bootstrap/Bootstrap.csproj"] },
        { name: "/src/test/", projects: ["src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj"] },
      ],
    });
  });

  it.each([
    ["build", () => new DotNetCleanArchitectureBuildArtifactProducer()],
    ["web-api", () => new DotNetCleanArchitectureWebApiArtifactProducer()],
    ["bootstrap", () => new DotNetCleanArchitectureBootstrapArtifactProducer()],
    ["core", () => new DotNetCleanArchitectureCoreArtifactProducer()],
    ["infra-persistence", () => new DotNetCleanArchitectureInfraPersistenceArtifactProducer()],
  ])("rejects an invalid model in the %s producer", (_name, createProducer) => {
    expect(() => createProducer().produce(requestWith(["build", "core"], "14", null))).toThrow(
      DotNetModelValidationError,
    );
  });
});
