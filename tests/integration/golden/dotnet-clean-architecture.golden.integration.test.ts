import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  DOTNET_SDK_ALLOW_PRERELEASE,
  DOTNET_SDK_ROLL_FORWARD,
  DOTNET_SDK_VERSION,
  DOTNET_TEST_RUNNER,
} from "@corporate-code-generator/adapter-dotnet";
import { createGoldenTreeFixture } from "../../support/GoldenGeneration.js";

const golden = createGoldenTreeFixture({
  tree: "dotnet-clean-architecture",
  modelPath: "examples/wallet-service/model.yaml",
  profileId: "dotnet-clean-architecture",
});

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

describe("golden tree dotnet-clean-architecture", () => {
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

  // The repository's CI installs the SDK from this golden file (setup-dotnet's
  // global-json-file input), so it must say what the adapter pins.
  it("pins the SDK the adapter declares in the golden global.json", () => {
    const globalJson = JSON.parse(
      readFileSync(join(repoRoot, "tests/golden/dotnet-clean-architecture/build/global.json"), "utf8"),
    ) as {
      sdk: { version: string; rollForward: string; allowPrerelease: boolean };
      test: { runner: string };
    };

    expect(globalJson.sdk).toEqual({
      version: DOTNET_SDK_VERSION,
      rollForward: DOTNET_SDK_ROLL_FORWARD,
      allowPrerelease: DOTNET_SDK_ALLOW_PRERELEASE,
    });
    expect(globalJson.test).toEqual({ runner: DOTNET_TEST_RUNNER });
  });
});
