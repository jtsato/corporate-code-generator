import { beforeAll, describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "dotnet-clean-architecture-efcore",
  modelPath: "examples/wallet-service/model.yaml",
  profileId: "dotnet-clean-architecture",
  options: [["persistence", "efcore"]],
});

describe("golden tree dotnet-clean-architecture-efcore", () => {
  beforeAll(async () => { await golden.generate(); }, 120_000);

  it("has the measured EF Core golden inventory", () => {
    expect(golden.goldenFileCount).toBe(156);
  });

  it.each(golden.modules)("matches every golden file of module %s", (module) => {
    golden.expectModuleMatches(module);
  });

  it("leaves no golden file unmatched or duplicated", () => {
    expect(golden.unmatchedGoldenFiles()).toEqual([]);
    expect(golden.duplicateTargets()).toEqual([]);
  });
});
