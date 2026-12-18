import { beforeAll, describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "dotnet-clean-architecture-efcore-audited",
  modelPath: "examples/audited-wallet-service/model.yaml",
  profileId: "dotnet-clean-architecture",
  options: [["persistence", "efcore"]],
});

describe("golden delta dotnet-clean-architecture-efcore-audited", () => {
  beforeAll(async () => { await golden.generate(); }, 120_000);

  it("has the approved auditing delta", () => {
    expect(golden.goldenFileCount).toBeGreaterThan(0);
  });

  it.each(golden.modules)("matches every audited EF Core golden file of module %s", (module) => {
    golden.expectModuleMatches(module);
  });

  it("leaves no audited golden file unmatched or duplicated", () => {
    expect(golden.unmatchedGoldenFiles()).toEqual([]);
    expect(golden.duplicateTargets()).toEqual([]);
  });
});
