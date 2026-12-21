import { describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "dotnet-clean-architecture-audited",
  modelPath: "examples/audited-wallet-service/model.yaml",
  profileId: "dotnet-clean-architecture",
});

describe("golden delta dotnet-clean-architecture-audited", () => {
  // Generation runs inside the test rather than in beforeAll: Stryker then
  // attributes the generator's coverage to this test instead of treating every
  // mutant it reaches as static and rerunning the whole suite for it (ADR-133).
  it("matches every audited golden file of every module", async () => {
    await golden.generate();
    expect(golden.goldenFileCount).toBe(156);
    for (const module of golden.modules) golden.expectModuleMatches(module);
    expect(golden.unmatchedGoldenFiles()).toEqual([]);
    expect(golden.duplicateTargets()).toEqual([]);
  }, 120_000);
});
