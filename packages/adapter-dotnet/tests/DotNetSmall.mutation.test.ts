import { describe, expect, it } from "vitest";

import type { GenerationRequest } from "@corporate-code-generator/core";

import { DotNetCleanArchitectureCoreArtifactProducer } from "../src/generation/DotNetCleanArchitectureCoreArtifactProducer.js";
import { normalizeDockerImageName } from "../src/naming/DockerImageName.js";
import { DotNetSolutionTransformer } from "../src/transformers/DotNetSolutionTransformer.js";

describe("core clock selection", () => {
  it("emits the clock when only one of the entities is audited", () => {
    const id = { name: "id", type: "uuid", required: true, identifier: true };
    const invocations = new DotNetCleanArchitectureCoreArtifactProducer().produce({
      application: {
        schemaVersion: "1.0",
        name: "wallet-service",
        namespace: "io.github.jtsato.walletservice",
        entities: [
          { name: "Wallet", audited: true, attributes: [id] },
          { name: "Account", attributes: [id] },
        ],
      },
      profile: {
        id: "dotnet-clean-architecture",
        version: "0.1.0",
        technology: { language: "csharp", languageVersion: "14", framework: "aspnetcore" },
      },
      modules: [{ id: "core", requires: [] }],
      options: new Map(),
    } as unknown as GenerationRequest);

    expect(invocations.map((invocation) => invocation.templateId)).toContain("core-clock");
  });
});

describe("Docker image name digits", () => {
  it("keeps the first and the last digit", () => {
    expect(normalizeDockerImageName("a0b9")).toBe("a0b9");
  });
});

// The shipped project map only has paths of one depth, so the folder rule is
// exercised through the map the constructor accepts.
describe("solution folders for an injected project map", () => {
  it("creates one folder per level above the project directory", () => {
    const solution = new DotNetSolutionTransformer({ deep: ["a/b/c/d/P/P.csproj"] }).transform(["deep"]);

    expect(solution.folders.map((folder) => folder.name)).toEqual(["/a/", "/a/b/", "/a/b/c/", "/a/b/c/d/"]);
    expect(solution.folders.at(-1)!.projects).toEqual(["a/b/c/d/P/P.csproj"]);
  });

  it("creates no folder for a project directory at the root", () => {
    expect(new DotNetSolutionTransformer({ flat: ["P/P.csproj"] }).transform(["flat"]).folders).toEqual([]);
  });
});
