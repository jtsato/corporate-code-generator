import { execFile } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { detectDocker, detectMaven, integrationTestWithMaven } from "./support/MavenSmokeSupport.js";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");

/** Counts from the root element of a JUnit XML report. */
function suiteCounts(report: string): { readonly tests: number; readonly skipped: number; readonly failures: number; readonly errors: number } {
  const attribute = (name: string): number => {
    const match = new RegExp(`<testsuite[^>]*\\s${name}="(\\d+)"`).exec(report);
    if (match === null) throw new Error(`The report has no '${name}' attribute.`);
    return Number(match[1]);
  };
  return { tests: attribute("tests"), skipped: attribute("skipped"), failures: attribute("failures"), errors: attribute("errors") };
}

describe("Java multi-module Testcontainers smoke test", () => {
  it("verifies the generated persistence provider against a real database when Docker is available", async ({ skip }) => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();
    const maven = await detectMaven(repoRoot);
    if (!maven.available) {
      const message = "Testcontainers smoke skipped: Maven executable was not found. Set CODEGEN_REQUIRE_MAVEN_SMOKE=true to require Maven.";
      if (process.env.CODEGEN_REQUIRE_MAVEN_SMOKE === "true") throw new Error(message);
      console.warn(message); skip(message); return;
    }
    const docker = await detectDocker();
    if (!docker.available) {
      const message = `Testcontainers smoke skipped: ${docker.reason} Set CODEGEN_REQUIRE_DOCKER_SMOKE=true to require Docker.`;
      if (process.env.CODEGEN_REQUIRE_DOCKER_SMOKE === "true") throw new Error(message);
      console.warn(message); skip(message); return;
    }
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-multimodule-testcontainers-smoke-"));
    try {
      await execFileAsync(process.execPath, [cliEntryPoint, "generate", "examples/wallet-service/model.yaml", "--profile", "java-spring-clean-multimodule", "--output", outputRoot], { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
      await integrationTestWithMaven(outputRoot, "integration-test", "infra/database");

      // Failsafe reports success even when it selected no tests, so assert the
      // report exists and that the container-backed test methods actually ran.
      const report = await readFile(
        join(outputRoot, "infra", "database", "target", "failsafe-reports", "TEST-io.github.jtsato.walletservice.infra.database.domains.wallet.WalletGatewayProviderIT.xml"),
        "utf8",
      );
      expect(report).toContain('errors="0"');
      expect(report).toContain('failures="0"');
      expect(report).toContain("shouldCreateAndReadRecordOnTheContainerDatabase");
    } finally { await rm(outputRoot, { recursive: true, force: true }); }
  }, 900_000);

  it("verifies the generated relationships and their concurrency against PostgreSQL when Docker is available", async ({ skip }) => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();
    const maven = await detectMaven(repoRoot);
    if (!maven.available) {
      const message = "Relationship Testcontainers smoke skipped: Maven executable was not found. Set CODEGEN_REQUIRE_MAVEN_SMOKE=true to require Maven.";
      if (process.env.CODEGEN_REQUIRE_MAVEN_SMOKE === "true") throw new Error(message);
      console.warn(message); skip(message); return;
    }
    const docker = await detectDocker();
    if (!docker.available) {
      const message = `Relationship Testcontainers smoke skipped: ${docker.reason} Set CODEGEN_REQUIRE_DOCKER_SMOKE=true to require Docker.`;
      if (process.env.CODEGEN_REQUIRE_DOCKER_SMOKE === "true") throw new Error(message);
      console.warn(message); skip(message); return;
    }
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-multimodule-relationship-testcontainers-smoke-"));
    try {
      await execFileAsync(process.execPath, [cliEntryPoint, "generate", "examples/customer-order-service/model.yaml", "--profile", "java-spring-clean-multimodule", "--output", outputRoot], { cwd: repoRoot, maxBuffer: 10 * 1024 * 1024 });
      await integrationTestWithMaven(outputRoot, "integration-test", "infra/database");

      // Failsafe succeeds when it selects nothing, so each report must exist, must have run
      // tests, and must name the scenarios this smoke exists to prove.
      const reports = join(outputRoot, "infra", "database", "target", "failsafe-reports");
      const domain = "io.github.jtsato.customerorderservice.infra.database.domains.order";
      const expectations: readonly (readonly [string, readonly string[]])[] = [
        [`${domain}.OrderGatewayProviderIT`, ["shouldFindSeededRecordWithItsParentsOnTheContainerDatabase", "shouldCreateRecordWithExistingParentsOnTheContainerDatabase"]],
        [`${domain}.OrderGatewayProviderConcurrencyIT`, ["shouldNeverKeepAnActiveRecordUnderADeletedCustomerWhenCreateRacesTheParentDelete", "shouldNeverRestoreARecordUnderADeletedCustomerWhenRestoreRacesTheParentDelete"]],
      ];
      for (const [className, testNames] of expectations) {
        const report = await readFile(join(reports, `TEST-${className}.xml`), "utf8");
        const counts = suiteCounts(report);
        expect(counts.tests, className).toBeGreaterThan(0);
        expect(counts, className).toMatchObject({ skipped: 0, failures: 0, errors: 0 });
        for (const testName of testNames) expect(report, className).toContain(testName);
      }
    } finally { await rm(outputRoot, { recursive: true, force: true }); }
  }, 900_000);
});
