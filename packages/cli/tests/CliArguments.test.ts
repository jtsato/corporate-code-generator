import { resolve } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { parseGenerateOptions, printUsage, run } from "../src/CliArguments.js";

const model = "examples/wallet-service/model.yaml";

describe("parseGenerateOptions", () => {
  it("parses every option into GenerateOptions", () => {
    const options = parseGenerateOptions([
      model,
      "--profile", "java-spring-clean",
      "--module", "domain",
      "--module", "application",
      "--option", "persistence=typeorm",
      "--option", "other=value=with=equals",
      "--output", "out",
      "--dry-run",
    ]);

    expect(options.modelPath).toBe(resolve(process.cwd(), model));
    expect(options.profileId).toBe("java-spring-clean");
    expect(options.moduleIds).toEqual(["domain", "application"]);
    expect([...options.optionAssignments]).toEqual([["persistence", "typeorm"], ["other", "value=with=equals"]]);
    expect(options.outputDirectory).toBe("out");
    expect(options.dryRun).toBe(true);
  });

  it("defaults to no modules, no options, no output, and not a dry run", () => {
    const options = parseGenerateOptions([model, "--profile", "p"]);

    expect(options.moduleIds).toEqual([]);
    expect(options.optionAssignments.size).toBe(0);
    expect(options.outputDirectory).toBeUndefined();
    expect(options.dryRun).toBe(false);
  });

  it("rejects a missing model path", () => {
    expect(() => parseGenerateOptions([])).toThrow("Missing application model path.");
    expect(() => parseGenerateOptions(["--profile", "p"])).toThrow("Missing application model path.");
  });

  it.each(["--profile", "--output", "--module", "--option"])("rejects %s without a value", (option) => {
    expect(() => parseGenerateOptions([model, option])).toThrow(`Option '${option}' requires a value.`);
    expect(() => parseGenerateOptions([model, option, "--dry-run"])).toThrow(`Option '${option}' requires a value.`);
  });

  it("rejects unknown options", () => {
    expect(() => parseGenerateOptions([model, "--profile", "p", "--bogus"])).toThrow("Unknown option '--bogus'.");
    expect(() => parseGenerateOptions([model, "stray"])).toThrow("Unknown option 'stray'.");
  });

  it("requires a profile", () => {
    expect(() => parseGenerateOptions([model])).toThrow("Option '--profile' is required.");
  });

  it.each(["noequals", "=value", "id="])("rejects the malformed assignment %s", (assignment) => {
    expect(() => parseGenerateOptions([model, "--profile", "p", "--option", assignment]))
      .toThrow(`Option '--option' expects 'id=value', received '${assignment}'.`);
  });

  it("rejects an option assigned twice", () => {
    expect(() => parseGenerateOptions([model, "--profile", "p", "--option", "a=1", "--option", "a=2"]))
      .toThrow("Option 'a' is assigned more than once.");
  });
});

describe("run", () => {
  let log: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    log.mockRestore();
    error.mockRestore();
  });

  const out = (): string => log.mock.calls.flat().join("\n");
  const err = (): string => error.mock.calls.flat().join("\n");
  const argv = (...args: string[]): string[] => ["node", "codegen", ...args];

  it("prints usage and fails without a command", async () => {
    expect(await run(argv())).toBe(1);
    expect(out()).toContain("Usage:");
  });

  it.each(["--help", "-h", "help"])("prints usage and succeeds for %s", async (flag) => {
    expect(await run(argv(flag))).toBe(0);
    expect(out()).toContain("codegen generate <model>");
    expect(err()).toBe("");
  });

  it("rejects an unknown command", async () => {
    expect(await run(argv("bogus"))).toBe(1);
    expect(err()).toContain("Unknown command: bogus");
    expect(out()).toContain("Usage:");
  });

  it("requires a model path for validate", async () => {
    expect(await run(argv("validate"))).toBe(1);
    expect(err()).toContain("Missing application model path.");
    expect(out()).toContain("Usage:");
  });

  it("validates a model", async () => {
    expect(await run(argv("validate", model))).toBe(0);
    expect(out()).toContain("Model is valid.");
  });

  it("returns the validation failure exit code", async () => {
    expect(await run(argv("validate", "examples/does-not-exist.yaml"))).toBe(1);
    expect(err()).toContain("ENOENT");
  });

  it("reports generate usage errors as CLI001", async () => {
    expect(await run(argv("generate", model))).toBe(1);
    expect(err()).toBe("Error CLI001: Option '--profile' is required.");
  });

  it("runs a dry-run generation", async () => {
    expect(await run(argv("generate", model, "--profile", "java-spring-clean", "--module", "domain", "--dry-run"))).toBe(0);
    expect(out()).toContain("CREATE src/main/java/io/github/jtsato/walletservice/domain/Wallet.java");
  });

  it("returns the generation failure exit code", async () => {
    expect(await run(argv("generate", model, "--profile", "nope", "--dry-run"))).toBe(1);
    expect(err()).toContain("Error");
  });

  it("prints the full usage text", () => {
    printUsage();
    expect(out()).toContain("--option <id>=<v>   Select a profile technology option");
    expect(out()).toContain("-h, --help          Show help");
  });
});
