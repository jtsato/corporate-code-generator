import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { detectMaven, testWithMaven } from "./support/MavenSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");

interface RelationshipHttpCase {
  readonly model: string;
  readonly namespace: string;
  /** Test class name and the scenarios that must appear in its report. */
  readonly classes: readonly (readonly [string, readonly string[]])[];
}

const common = [
  "shouldCreateWithItsParentsAndReturnTheirIdentifiers",
  "shouldReportAMissingParentAsNotFound",
  "shouldTreatADeletedParentAsMissing",
  "shouldListTheRecordsOfOneParent",
  "shouldAnswerNotFoundWhenListingTheRecordsOfAMissingParent",
  "shouldRefuseToDeleteAParentThatStillHasActiveRecords",
  "shouldRefuseToRestoreARecordWhoseParentIsDeleted",
  "shouldKeepTheParentsWhenPatchOmitsThem",
  "shouldRejectPatchingARequiredParentToNull",
];

const cases: readonly RelationshipHttpCase[] = [
  {
    model: "examples/customer-order-service/model.yaml",
    namespace: "io.github.jtsato.customerorderservice",
    classes: [["OrderHttpRelationshipTests", common]],
  },
  {
    // Adds an optional relationship, so the PATCH-null-removes scenario is generated and run.
    model: "tests/fixtures/java-relationships-chain-model.yaml",
    namespace: "io.example.rich",
    classes: [
      ["OrderHttpRelationshipTests", [...common, "shouldRemoveAnOptionalParentWhenPatchSendsNull"]],
      ["CustomerHttpRelationshipTests", common],
    ],
  },
];

function suiteCounts(report: string): { readonly tests: number; readonly skipped: number; readonly failures: number; readonly errors: number } {
  const attribute = (name: string): number => {
    const match = new RegExp(`<testsuite[^>]*\\s${name}="(\\d+)"`).exec(report);
    if (match === null) throw new Error(`The report has no '${name}' attribute.`);
    return Number(match[1]);
  };
  return { tests: attribute("tests"), skipped: attribute("skipped"), failures: attribute("failures"), errors: attribute("errors") };
}

describe("Java multi-module relationship HTTP smoke test", () => {
  for (const testCase of cases) {
    it(`serves the relationship contract of ${testCase.model} over HTTP when Maven is available`, async ({ skip }) => {
      await expect(access(cliEntryPoint)).resolves.toBeUndefined();
      const maven = await detectMaven(repoRoot);
      if (!maven.available) {
        const message = "Relationship HTTP smoke skipped: Maven executable was not found. Set CODEGEN_REQUIRE_MAVEN_SMOKE=true to require Maven.";
        if (process.env.CODEGEN_REQUIRE_MAVEN_SMOKE === "true") throw new Error(message);
        console.warn(message); skip(message); return;
      }
      const outputRoot = await mkdtemp(join(tmpdir(), "ccg-multimodule-http-relationship-smoke-"));
      try {
        await execFileAsync(process.execPath, [cliEntryPoint, "generate", testCase.model, "--profile", "java-spring-clean-multimodule", "--output", outputRoot], { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
        await testWithMaven(outputRoot, "*HttpRelationshipTests");

        // Surefire succeeds when the pattern selects nothing, so the reports must prove the scenarios ran.
        for (const [className, scenarios] of testCase.classes) {
          const report = await readFile(join(outputRoot, "configuration", "target", "surefire-reports", `TEST-${testCase.namespace}.http.${className}.xml`), "utf8");
          const counts = suiteCounts(report);
          expect(counts.tests, className).toBeGreaterThanOrEqual(scenarios.length);
          expect(counts, className).toMatchObject({ skipped: 0, failures: 0, errors: 0 });
          for (const scenario of scenarios) expect(report, `${className} ${scenario}`).toContain(`name="${scenario}`);
        }
      } finally { await rm(outputRoot, { recursive: true, force: true }); }
    }, 300_000);
  }
});
