import { describe, expect, it } from "vitest";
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
