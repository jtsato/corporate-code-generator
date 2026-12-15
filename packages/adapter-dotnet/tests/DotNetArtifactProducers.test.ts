import { describe, expect, it } from "vitest";

import type { GenerationRequest } from "@corporate-code-generator/core";

import { DotNetCleanArchitectureBuildArtifactProducer } from "../src/generation/DotNetCleanArchitectureBuildArtifactProducer.js";
import { DotNetCleanArchitectureCoreArtifactProducer } from "../src/generation/DotNetCleanArchitectureCoreArtifactProducer.js";
import { DotNetModelValidationError } from "../src/validation/DotNetModelValidationError.js";

function requestWith(
  moduleIds: readonly string[] = ["build", "core"],
  languageVersion = "14",
  namespace: string | null = "io.github.jtsato.walletservice",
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
    profile: { technology: { language: "csharp", languageVersion, framework: "aspnetcore" } },
    modules: moduleIds.map((id) => ({ id, requires: [] })),
    options: new Map(),
  } as unknown as GenerationRequest;
}

describe("dotnet clean architecture artifact producers", () => {
  it("declares the expected profile and module identifiers", () => {
    const build = new DotNetCleanArchitectureBuildArtifactProducer();
    const core = new DotNetCleanArchitectureCoreArtifactProducer();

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
    ]);
  });

  it("gives the build templates the platform values, the profile's language version and the solution", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith());

    expect(invocation?.model).toEqual({
      sdkVersion: "10.0.115",
      sdkRollForward: "latestPatch",
      sdkAllowPrerelease: false,
      targetFramework: "net10.0",
      languageVersion: "14",
      testRunner: "Microsoft.Testing.Platform",
      nugetSource: { key: "nuget.org", url: "https://api.nuget.org/v3/index.json" },
      packageVersions: [{ id: "xunit.v3", version: "4.0.4" }],
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Core/Core.csproj"] },
        { name: "/src/test/", projects: ["src/test/UnitTest.Core/UnitTest.Core.csproj"] },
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
      ];
      const testFiles: [string, string][] = [
        ["core-create-use-case-test", `Create${typeName}UseCaseTests`],
        ["core-get-by-id-use-case-test", `Get${typeName}ByIdUseCaseTests`],
      ];

      return (testsOnly ? testFiles : entityFiles).map(([id, className]) => [id, { featureName, className }]);
    };

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["core-project", {}],
      ["core-exception", {}],
      ["core-field-violation", {}],
      ["core-validation-exception", {}],
      ["core-not-found-exception", {}],
      ...perEntity("Wallets", "Wallet"),
      ...perEntity("Accounts", "Account"),
      ["core-unit-test-project", {}],
      ...perEntity("Wallets", "Wallet", true),
      ...perEntity("Accounts", "Account", true),
    ]);
    expect(invocations).toHaveLength(5 + 22 + 1 + 4);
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
    expect(model("core-unit-test-project")).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.UnitTest.Core",
      assemblyName: "Io.Github.Jtsato.Walletservice.UnitTest.Core",
      packageReferences: ["xunit.v3"],
      projectReferences: ["../../main/Core/Core.csproj"],
    });
  });

  it.each([
    ["build", new DotNetCleanArchitectureBuildArtifactProducer()],
    ["core", new DotNetCleanArchitectureCoreArtifactProducer()],
  ])("rejects an invalid model in the %s producer", (_name, producer) => {
    expect(() => producer.produce(requestWith(["build", "core"], "14", null))).toThrow(
      DotNetModelValidationError,
    );
  });
});
