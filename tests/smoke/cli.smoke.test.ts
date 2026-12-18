import { access, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";

const execFileAsync = promisify(execFile);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const cliEntryPoint = join(repoRoot, "packages", "cli", "dist", "index.js");

interface CommandResult { readonly code: number; readonly stdout: string; readonly stderr: string; }

async function runCli(args: readonly string[]): Promise<CommandResult> {
  try {
    const result = await execFileAsync(process.execPath, [cliEntryPoint, ...args], { cwd: repoRoot });
    return { code: 0, stdout: result.stdout, stderr: result.stderr };
  } catch (error) {
    const failure = error as { code?: number; stdout?: string; stderr?: string };
    return { code: typeof failure.code === "number" ? failure.code : 1, stdout: failure.stdout ?? "", stderr: failure.stderr ?? "" };
  }
}

async function runBatchCli(requests: readonly string[]): Promise<CommandResult> {
  return await new Promise<CommandResult>((resolveResult, reject) => {
    const child = spawn(process.execPath, [cliEntryPoint, "batch"], { cwd: repoRoot });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => resolveResult({ code: code ?? 1, stdout, stderr }));
    child.stdin.end(`${requests.join("\n")}\n`);
  });
}

describe("batch CLI smoke test", () => {
  it("matches one-shot plan and output bytes, and returns one JSON result per request", async () => {
    const batchRoot = await mkdtemp(join(tmpdir(), "ccg-batch-smoke-"));
    const singleRoot = await mkdtemp(join(tmpdir(), "ccg-single-smoke-"));
    const args = ["generate", "examples/wallet-service/model.yaml", "--profile", "java-spring-clean", "--module", "domain"];
    try {
      const oneShotPreview = await runCli([...args, "--dry-run"]);
      expect(oneShotPreview.code).toBe(0);
      const oneShotWrite = await runCli([...args, "--output", singleRoot]);
      expect(oneShotWrite.code).toBe(0);

      const batch = await runBatchCli([
        JSON.stringify({ id: "preview", args: [...args, "--dry-run"] }),
        JSON.stringify({ id: "write", args: [...args, "--output", batchRoot] }),
      ]);
      expect(batch.code).toBe(0);
      expect(batch.stderr).toBe("");
      const responses = batch.stdout.trim().split("\n").map((line) => JSON.parse(line));
      expect(responses).toHaveLength(2);
      expect(responses[0]).toMatchObject({ id: "preview", ok: true, summary: { operations: 1, create: 1 } });
      expect(responses[1]).toMatchObject({ id: "write", ok: true, summary: { operations: 1, create: 1 } });
      expect(responses[0].operations).toEqual(responses[1].operations);
      expect(oneShotPreview.stdout).toContain(`CREATE ${responses[0].operations[0].targetPath}`);
      const relativeFile = "src/main/java/io/github/jtsato/walletservice/domain/Wallet.java";
      expect(await readFile(join(batchRoot, relativeFile)))
        .toEqual(await readFile(join(singleRoot, relativeFile)));
    } finally {
      await rm(batchRoot, { recursive: true, force: true });
      await rm(singleRoot, { recursive: true, force: true });
    }
  });
});

describe("CLI smoke test", () => {
  it("validates, previews, and generates the wallet Golden Path", async () => {
    await expect(access(cliEntryPoint)).resolves.toBeUndefined();

    const dryRunRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-dry-"));
    const outputRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-output-"));
    const partialRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-partial-"));
    const buildRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-build-"));
    const bootstrapRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-bootstrap-"));
    const restRoot = await mkdtemp(join(tmpdir(), "ccg-smoke-rest-"));
    try {
      const model = "examples/wallet-service/model.yaml";
      const common = ["generate", model, "--profile", "java-spring-clean"];

      const validation = await runCli(["validate", model]);
      expect(validation.code).toBe(0);

      const dryRun = await runCli([...common, "--dry-run"]);
      expect(dryRun.code).toBe(0);
      expect(dryRun.stdout).toContain("CREATE pom.xml");
      expect(dryRun.stdout).toContain("CREATE src/main/java/io/github/jtsato/walletservice/domain/Wallet.java");
      expect(dryRun.stdout).toContain("CREATE src/main/java/io/github/jtsato/walletservice/application/WalletService.java");
      expect(dryRun.stdout).toContain("CREATE src/main/java/io/github/jtsato/walletservice/WalletServiceApplication.java");
      expect(dryRun.stdout).toContain("CREATE src/main/java/io/github/jtsato/walletservice/api/WalletController.java");
      expect(dryRun.stdout).toContain("CREATE src/main/java/io/github/jtsato/walletservice/api/WalletResponse.java");
      await expect(readdir(dryRunRoot)).resolves.toEqual([]);

      const generation = await runCli([...common, "--output", outputRoot]);
      expect(generation.code).toBe(0);

      const generatedPath = join(outputRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "domain", "Wallet.java");
      const goldenPath = join(repoRoot, "tests", "golden", "java-spring-clean", "domain", "Wallet.java");
      const [generated, golden] = await Promise.all([readFile(generatedPath, "utf8"), readFile(goldenPath, "utf8")]);
      expect(generated).toBe(golden);

      const generatedServicePath = join(outputRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "application", "WalletService.java");
      const serviceGoldenPath = join(repoRoot, "tests", "golden", "java-spring-clean", "application", "WalletService.java");
      const [generatedService, serviceGolden] = await Promise.all([readFile(generatedServicePath, "utf8"), readFile(serviceGoldenPath, "utf8")]);
      expect(generatedService).toBe(serviceGolden);

      const generatedBootstrap = await readFile(join(outputRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "WalletServiceApplication.java"), "utf8");
      const goldenBootstrap = await readFile(join(repoRoot, "tests", "golden", "java-spring-clean", "bootstrap", "WalletServiceApplication.java"), "utf8");
      expect(generatedBootstrap).toBe(goldenBootstrap);

      const generatedController = await readFile(join(outputRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "api", "WalletController.java"), "utf8");
      const goldenController = await readFile(join(repoRoot, "tests", "golden", "java-spring-clean", "api-rest", "WalletController.java"), "utf8");
      expect(generatedController).toBe(goldenController);

      const generatedResponse = await readFile(join(outputRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "api", "WalletResponse.java"), "utf8");
      const goldenResponse = await readFile(join(repoRoot, "tests", "golden", "java-spring-clean", "api-rest", "WalletResponse.java"), "utf8");
      expect(generatedResponse).toBe(goldenResponse);

      const generatedPom = await readFile(join(outputRoot, "pom.xml"), "utf8");
      const goldenPom = await readFile(join(repoRoot, "tests", "golden", "java-spring-clean", "build", "pom.xml"), "utf8");
      expect(generatedPom).toBe(goldenPom);

      const buildOnly = await runCli([...common, "--module", "build", "--output", buildRoot]);
      expect(buildOnly.code).toBe(0);
      await expect(readFile(join(buildRoot, "pom.xml"), "utf8")).resolves.not.toContain("spring-boot-starter-web");
      await expect(readFile(join(buildRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "domain", "Wallet.java"))).rejects.toMatchObject({ code: "ENOENT" });

      const bootstrapOnly = await runCli([...common, "--module", "bootstrap", "--output", bootstrapRoot]);
      expect(bootstrapOnly.code).toBe(0);
      await expect(readFile(join(bootstrapRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "WalletServiceApplication.java"))).resolves.toBeTruthy();
      await expect(readFile(join(bootstrapRoot, "pom.xml"))).rejects.toMatchObject({ code: "ENOENT" });

      const partial = await runCli([...common, "--module", "domain", "--output", partialRoot]);
      expect(partial.code).toBe(0);
      await expect(readFile(join(partialRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "domain", "Wallet.java"))).resolves.toBeTruthy();
      await expect(readFile(join(partialRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "application", "WalletService.java"))).rejects.toMatchObject({ code: "ENOENT" });

      const restOnly = await runCli([...common, "--module", "api-rest", "--output", restRoot]);
      expect(restOnly.code).toBe(0);
      await expect(readFile(join(restRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "domain", "Wallet.java"))).resolves.toBeTruthy();
      await expect(readFile(join(restRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "application", "WalletService.java"))).resolves.toBeTruthy();
      await expect(readFile(join(restRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "api", "WalletController.java"))).resolves.toBeTruthy();
      await expect(readFile(join(restRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "api", "WalletResponse.java"))).resolves.toBeTruthy();
      await expect(readFile(join(restRoot, "src", "main", "java", "io", "github", "jtsato", "walletservice", "WalletServiceApplication.java"))).rejects.toMatchObject({ code: "ENOENT" });
      await expect(readFile(join(restRoot, "pom.xml"))).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      await rm(dryRunRoot, { recursive: true, force: true });
      await rm(outputRoot, { recursive: true, force: true });
      await rm(partialRoot, { recursive: true, force: true });
      await rm(buildRoot, { recursive: true, force: true });
      await rm(bootstrapRoot, { recursive: true, force: true });
      await rm(restRoot, { recursive: true, force: true });
    }
  }, 15_000);
});

describe("CLI input hardening smoke test (ADR-112)", () => {
  const entity = "entities:\n  - name: Wallet\n    attributes:\n      - name: id\n        type: uuid\n        identifier: true\n        required: true\n";
  const model = (name: string, namespace: string): string =>
    `schemaVersion: "1.0"\napplication:\n  name: ${JSON.stringify(name)}\n  namespace: ${JSON.stringify(namespace)}\n${entity}`;

  it.each([
    ["java-spring-clean", model("wallet-service", "io.x</groupId><evil>1</evil><groupId>y"), "JAVA002"],
    ["java-spring-clean-multimodule", model("wallet-service", "io.x</groupId><evil>1</evil><groupId>y"), "JAVA002"],
    ["java-spring-clean", model("wallet/../../../escape", "io.github.jtsato.walletservice"), "JAVA005"],
    ["nestjs-clean-architecture", model("wallet/../../../escape", "io.github.jtsato.walletservice"), "NESTJS001"],
    ["java-spring-clean", `${model("wallet-service", "io.github.jtsato.walletservice")}  - name: wallet\n    attributes:\n      - name: id\n        type: uuid\n        identifier: true\n`, "FILEPLAN002"],
  ])("rejects the unsafe %s model with %s before writing any file", async (profile, content, code) => {
    const root = await mkdtemp(join(tmpdir(), "ccg-smoke-hardening-"));
    try {
      const modelPath = join(root, "model.yaml");
      const outputPath = join(root, "out");
      await writeFile(modelPath, content, "utf8");

      const result = await runCli(["generate", modelPath, "--profile", profile, "--output", outputPath]);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain(code);
      await expect(access(outputPath)).rejects.toThrow();
      await expect(readdir(root)).resolves.toEqual(["model.yaml"]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects an unsafe profile id before reading any path", async () => {
    const result = await runCli(["generate", "examples/wallet-service/model.yaml", "--profile", "../profiles/java-spring-clean", "--dry-run"]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain("PROFILE001");
  });
});
