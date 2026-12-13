import { beforeAll, describe, expect, it } from "vitest";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const base = "src/main/java/io/github/jtsato/walletservice";

// The single-module Java tree predates the module-prefixed layout, so each of
// its six goldens is mapped by hand, exactly as the CLI smoke suite does.
const golden = createGoldenTreeFixture({
  tree: "java-spring-clean",
  modelPath: "examples/wallet-service/model.yaml",
  profileId: "java-spring-clean",
  explicitTargets: new Map([
    ["domain/Wallet.java", `${base}/domain/Wallet.java`],
    ["application/WalletService.java", `${base}/application/WalletService.java`],
    ["bootstrap/WalletServiceApplication.java", `${base}/WalletServiceApplication.java`],
    ["api-rest/WalletController.java", `${base}/api/WalletController.java`],
    ["api-rest/WalletResponse.java", `${base}/api/WalletResponse.java`],
    ["build/pom.xml", "pom.xml"],
  ]),
});

describe("golden tree java-spring-clean", () => {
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
