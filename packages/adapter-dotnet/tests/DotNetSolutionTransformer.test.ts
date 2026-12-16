import { describe, expect, it } from "vitest";

import { DotNetSolutionTransformer, PROJECTS_BY_MODULE } from "../src/transformers/DotNetSolutionTransformer.js";

describe("DotNetSolutionTransformer", () => {
  it("lists no folder for the build module alone", () => {
    expect(new DotNetSolutionTransformer().transform(["build"])).toEqual({ folders: [] });
  });

  it("lists the ancestor folders, the Core project and its unit-test project for build and core", () => {
    expect(new DotNetSolutionTransformer().transform(["build", "core"])).toEqual({
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Core/Core.csproj"] },
        { name: "/src/test/", projects: ["src/test/UnitTest.Core/UnitTest.Core.csproj"] },
      ],
    });
  });

  it("does not depend on the order of the modules or on repeats", () => {
    const transformer = new DotNetSolutionTransformer();

    expect(transformer.transform(["core", "build", "core"])).toEqual(
      transformer.transform(["build", "core"]),
    );
  });

  it("lists the projects of core without build", () => {
    expect(new DotNetSolutionTransformer().transform(["core"]).folders).toHaveLength(3);
  });

  it("rejects a module the adapter owns no project for", () => {
    expect(() => new DotNetSolutionTransformer().transform(["gateway"])).toThrow(
      "Module 'gateway' has no solution projects declared by the .NET adapter.",
    );
  });

  it("lists the persistence projects next to the Core ones when infra-persistence is selected", () => {
    expect(new DotNetSolutionTransformer().transform(["build", "core", "infra-persistence"])).toEqual({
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

  it("lists the web API projects next to the Core ones when web-api is selected", () => {
    expect(new DotNetSolutionTransformer().transform(["build", "core", "web-api"])).toEqual({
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

  it("lists the Bootstrap projects in ordinal order next to the others when bootstrap is selected", () => {
    expect(new DotNetSolutionTransformer().transform(["build", "bootstrap", "core", "infra-persistence", "web-api"])).toEqual({
      folders: [
        { name: "/src/", projects: [] },
        {
          name: "/src/main/",
          projects: [
            "src/main/Bootstrap/Bootstrap.csproj",
            "src/main/Core/Core.csproj",
            "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
            "src/main/Infra.Persistence/Infra.Persistence.csproj",
          ],
        },
        {
          name: "/src/test/",
          projects: [
            "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
            "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
            "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
            "src/test/UnitTest.Core/UnitTest.Core.csproj",
          ],
        },
      ],
    });
    expect(PROJECTS_BY_MODULE.bootstrap).toEqual([
      "src/main/Bootstrap/Bootstrap.csproj",
      "src/test/IntegrationTest.Bootstrap/IntegrationTest.Bootstrap.csproj",
    ]);
  });

  it("declares that build owns no project and core owns Core and UnitTest.Core", () => {
    expect(PROJECTS_BY_MODULE.build).toEqual([]);
    expect(PROJECTS_BY_MODULE.core).toEqual([
      "src/main/Core/Core.csproj",
      "src/test/UnitTest.Core/UnitTest.Core.csproj",
    ]);
    expect(PROJECTS_BY_MODULE["infra-persistence"]).toEqual([
      "src/main/Infra.Persistence/Infra.Persistence.csproj",
      "src/test/IntegrationTest.Infra.Persistence/IntegrationTest.Infra.Persistence.csproj",
    ]);
    expect(PROJECTS_BY_MODULE["web-api"]).toEqual([
      "src/main/EntryPoint.WebApi/EntryPoint.WebApi.csproj",
      "src/test/IntegrationTest.EntryPoint.WebApi/IntegrationTest.EntryPoint.WebApi.csproj",
    ]);
  });

  it("orders folders and the projects of a folder ordinally, whatever the declaration order", () => {
    const transformer = new DotNetSolutionTransformer({
      b: ["src/test/Z/Z.csproj", "src/test/A/A.csproj", "src/main/M/M.csproj"],
      a: ["src/test/B/B.csproj", "src/main/Zed/Zed.csproj", "src/main/Zed/Zed.csproj", "tools/x/x/x.csproj"],
    });

    expect(transformer.transform(["b", "a"])).toEqual({
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/M/M.csproj", "src/main/Zed/Zed.csproj"] },
        { name: "/src/test/", projects: ["src/test/A/A.csproj", "src/test/B/B.csproj", "src/test/Z/Z.csproj"] },
        { name: "/tools/", projects: [] },
        { name: "/tools/x/", projects: ["tools/x/x/x.csproj"] },
      ],
    });
  });
});
