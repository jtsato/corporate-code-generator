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
      packageVersions: [],
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Core/Core.csproj"] },
      ],
    });
  });

  it("takes the language version from the profile", () => {
    const [invocation] = new DotNetCleanArchitectureBuildArtifactProducer().produce(requestWith(["build"], "15"));

    expect(invocation?.model).toMatchObject({ languageVersion: "15", folders: [] });
  });

  it("produces the project and one domain model per entity, in model order", () => {
    const invocations = new DotNetCleanArchitectureCoreArtifactProducer().produce(requestWith());

    expect(invocations.map((invocation) => [invocation.templateId, invocation.outputVariables])).toEqual([
      ["core-project", {}],
      ["core-domain-model", { featureName: "Wallets", typeName: "Wallet" }],
      ["core-domain-model", { featureName: "Accounts", typeName: "Account" }],
    ]);
    expect(invocations[0]?.model).toEqual({
      rootNamespace: "Io.Github.Jtsato.Walletservice.Core",
      assemblyName: "Io.Github.Jtsato.Walletservice.Core",
    });
    expect(invocations[1]?.model).toMatchObject({
      namespace: "Io.Github.Jtsato.Walletservice.Core.Domains.Wallets.Models",
      properties: [
        { name: "Id", type: "Guid", modifiers: "public required" },
        { name: "Balance", type: "decimal", modifiers: "public required" },
      ],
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
