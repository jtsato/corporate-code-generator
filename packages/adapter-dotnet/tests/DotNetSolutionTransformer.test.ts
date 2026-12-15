import { describe, expect, it } from "vitest";

import { DotNetSolutionTransformer } from "../src/transformers/DotNetSolutionTransformer.js";

describe("DotNetSolutionTransformer", () => {
  it("lists no folder for the build module alone", () => {
    expect(new DotNetSolutionTransformer().transform(["build"])).toEqual({ folders: [] });
  });

  it("lists the ancestor folders and the Core project for build and core", () => {
    expect(new DotNetSolutionTransformer().transform(["build", "core"])).toEqual({
      folders: [
        { name: "/src/", projects: [] },
        { name: "/src/main/", projects: ["src/main/Core/Core.csproj"] },
      ],
    });
  });

  it("does not depend on the order of the modules or on repeats", () => {
    const transformer = new DotNetSolutionTransformer();

    expect(transformer.transform(["core", "build", "core"])).toEqual(
      transformer.transform(["build", "core"]),
    );
  });

  it("lists the project of core without build", () => {
    expect(new DotNetSolutionTransformer().transform(["core"]).folders).toHaveLength(2);
  });

  it("rejects a module the adapter owns no project for", () => {
    expect(() => new DotNetSolutionTransformer().transform(["web-api"])).toThrow(
      "Module 'web-api' has no solution projects declared by the .NET adapter.",
    );
  });
});
