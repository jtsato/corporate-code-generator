import { describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "nestjs-clean-architecture-typeorm",
  modelPath: "examples/nestjs-wallet-service/model.yaml",
  profileId: "nestjs-clean-architecture",
  options: [["persistence", "typeorm"]],
});

describe("golden tree nestjs-clean-architecture-typeorm", () => {
  // Generation runs inside the test rather than in beforeAll: Stryker then
  // attributes the generator's coverage to this test instead of treating every
  // mutant it reaches as static and rerunning the whole suite for it (ADR-133).
  it("matches every golden file of every module", async () => {
    await golden.generate();
    expect(golden.goldenFileCount).toBeGreaterThan(0);
    for (const module of golden.modules) golden.expectModuleMatches(module);
    expect(golden.unmatchedGoldenFiles()).toEqual([]);
    expect(golden.duplicateTargets()).toEqual([]);
  }, 120_000);
});
