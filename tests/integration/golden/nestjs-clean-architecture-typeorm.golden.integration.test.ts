import { beforeAll, describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "nestjs-clean-architecture-typeorm",
  modelPath: "examples/nestjs-wallet-service/model.yaml",
  profileId: "nestjs-clean-architecture",
  options: [["persistence", "typeorm"]],
});

describe("golden tree nestjs-clean-architecture-typeorm", () => {
  beforeAll(async () => { await golden.generate(); }, 120_000);

  it("has golden files to compare", () => {
    expect(golden.goldenFileCount).toBeGreaterThan(0);
  });

  it.each(golden.modules)("matches every golden file of module %s", (module) => {
    golden.expectModuleMatches(module);
  });

  it("leaves no golden file unmatched", () => {
    expect(golden.unmatchedGoldenFiles()).toEqual([]);
    expect(golden.duplicateTargets()).toEqual([]);
  });
});
