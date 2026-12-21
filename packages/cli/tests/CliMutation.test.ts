import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { EventEmitter } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough, Readable, Writable } from "node:stream";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ModelLoader,
  ModuleResolver,
  OptionResolver,
  ProfileResolver,
} from "@corporate-code-generator/core";

import { run } from "../src/CliArguments.js";
import * as cliArguments from "../src/CliArguments.js";
import { formatCliError } from "../src/CliErrorFormatter.js";
import { processBatchLine, runBatch } from "../src/commands/BatchCommand.js";
import * as batchCommand from "../src/commands/BatchCommand.js";
import { GenerateCommand } from "../src/commands/GenerateCommand.js";
import { ValidateCommand } from "../src/commands/ValidateCommand.js";

vi.mock("../src/CliArguments.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/CliArguments.js")>();
  return { ...original, parseGenerateOptions: vi.fn(original.parseGenerateOptions) };
});

vi.mock("../src/commands/BatchCommand.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/commands/BatchCommand.js")>();
  return { ...original, runBatch: vi.fn(original.runBatch) };
});

const model = "examples/wallet-service/model.yaml";
const domainArgs = ["generate", model, "--profile", "java-spring-clean", "--module", "domain"];
const argv = (...args: string[]): string[] => ["node", "codegen", ...args];

let log: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  error = vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("run dispatch", () => {
  it("prints usage on stdout and nothing on stderr without a command", async () => {
    expect(await run(argv())).toBe(1);
    expect(error).not.toHaveBeenCalled();
    expect(log.mock.calls.flat().join("\n")).toContain("Usage:");
  });

  it("separates the unknown command message from the usage with an empty line", async () => {
    expect(await run(argv("bogus"))).toBe(1);
    expect(error.mock.calls).toEqual([["Unknown command: bogus"], []]);
  });

  it("separates the missing model message from the usage with an empty line", async () => {
    expect(await run(argv("validate"))).toBe(1);
    expect(error.mock.calls).toEqual([["Missing application model path."], []]);
  });

  it("rejects batch options before reading stdin", async () => {
    expect(await run(argv("batch", "--x"))).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI001: 'batch' takes no command-line options; send generate requests on stdin."]]);
    expect(batchCommand.runBatch).not.toHaveBeenCalled();
  });

  it("delegates batch without options to the batch transport", async () => {
    vi.mocked(batchCommand.runBatch).mockResolvedValueOnce(7);

    expect(await run(argv("batch"))).toBe(7);
    expect(batchCommand.runBatch).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
  });

  it("reports a batch transport failure with its message", async () => {
    vi.mocked(batchCommand.runBatch).mockRejectedValueOnce(new Error("pipe closed"));

    expect(await run(argv("batch"))).toBe(1);
    expect(error.mock.calls).toEqual([["Error: pipe closed"]]);
  });

  it("reports a non-error batch transport failure generically", async () => {
    vi.mocked(batchCommand.runBatch).mockRejectedValueOnce("boom");

    expect(await run(argv("batch"))).toBe(1);
    expect(error.mock.calls).toEqual([["Error: Batch transport failed."]]);
  });

  it("reports a non-error generate failure as invalid usage", async () => {
    vi.spyOn(GenerateCommand.prototype, "execute").mockRejectedValueOnce("boom");

    expect(await run(argv(...domainArgs, "--dry-run"))).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI001: Invalid command usage."]]);
  });

  it("reports an error thrown by generate with its message", async () => {
    vi.spyOn(GenerateCommand.prototype, "execute").mockRejectedValueOnce(new Error("exploded"));

    expect(await run(argv(...domainArgs, "--dry-run"))).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI001: exploded"]]);
  });
});

describe("batch request validation", () => {
  const failure = (id: string | null, message: string) => ({ id, ok: false, errors: [`Error CLI001: ${message}`] });

  it.each(["null", "[]", "5", "\"text\""])("rejects the non-object request %s", async (line) => {
    expect(await processBatchLine(line)).toEqual(failure(null, "Request must be a JSON object."));
  });

  it.each([
    ["a missing id", "{}"],
    ["a numeric id", JSON.stringify({ id: 5, args: [] })],
    ["a blank id", JSON.stringify({ id: "   ", args: [] })],
  ])("rejects %s", async (_name, line) => {
    expect(await processBatchLine(line)).toEqual(failure(null, "Request id must be a non-empty string."));
  });

  it("keeps the id of an otherwise invalid request", async () => {
    expect(await processBatchLine(JSON.stringify({ id: "r1", args: "generate" })))
      .toEqual(failure("r1", "Request args must be an array of strings."));
    expect(await processBatchLine(JSON.stringify({ id: "r2", args: ["generate", 1] })))
      .toEqual(failure("r2", "Request args must be an array of strings."));
  });

  it("falls back to a generic message when option parsing throws a non-error", async () => {
    vi.mocked(cliArguments.parseGenerateOptions).mockImplementationOnce(() => {
      throw "boom";
    });

    expect(await processBatchLine(JSON.stringify({ id: "r", args: domainArgs })))
      .toEqual(failure("r", "Invalid command usage."));
  });

  it("counts only CREATE operations in the summary", async () => {
    vi.spyOn(GenerateCommand.prototype, "generate").mockResolvedValueOnce({
      operations: [
        { kind: "CREATE", targetPath: "a.txt", content: "x" },
        { kind: "DELETE", targetPath: "b.txt", content: "" },
      ],
    } as never);

    expect(await processBatchLine(JSON.stringify({ id: "r", args: domainArgs }))).toEqual({
      id: "r",
      ok: true,
      operations: [{ kind: "CREATE", targetPath: "a.txt" }, { kind: "DELETE", targetPath: "b.txt" }],
      summary: { operations: 2, create: 1 },
    });
  });
});

describe("batch transport", () => {
  const dryRun = (id: string): string => `${JSON.stringify({ id, args: [...domainArgs, "--dry-run"] })}\n`;

  it("ignores blank and whitespace-only lines", async () => {
    const output: string[] = [];
    const sink = new Writable({ write(chunk, _encoding, callback) { output.push(String(chunk)); callback(); } });

    const exitCode = await runBatch(Readable.from(["   \n", "\n", dryRun("only")]), sink, new EventEmitter());

    expect(exitCode).toBe(0);
    expect(output.join("").trim().split("\n").map((line) => JSON.parse(line).id)).toEqual(["only"]);
  });

  it("keeps the exit code of the first signal when a second one arrives", async () => {
    const signals = new EventEmitter();
    const sink = new Writable({
      write(_chunk, _encoding, callback) {
        signals.emit("SIGINT");
        signals.emit("SIGTERM");
        callback();
      },
    });

    expect(await runBatch(Readable.from([dryRun("first"), dryRun("second")]), sink, signals)).toBe(130);
  });

  it("stops reading an open input as soon as a signal arrives", async () => {
    const signals = new EventEmitter();
    const input = new PassThrough();
    const sink = new Writable({
      write(_chunk, _encoding, callback) {
        signals.emit("SIGTERM");
        callback();
      },
    });
    input.write(dryRun("first"));

    const outcome = await Promise.race([
      runBatch(input, sink, signals),
      new Promise<string>((resolve) => setTimeout(() => resolve("still waiting"), 3000)),
    ]);
    input.destroy();

    expect(outcome).toBe(143);
  });

  it("detaches the input when the transport fails", async () => {
    const input = new PassThrough();
    const sink = new Writable({ write(_chunk, _encoding, callback) { callback(new Error("disk full")); } });
    sink.on("error", () => undefined);
    input.write(dryRun("first"));

    await expect(runBatch(input, sink, new EventEmitter())).rejects.toThrow("disk full");
    const listeners = input.listenerCount("data") + input.listenerCount("end");
    input.destroy();

    expect(listeners).toBe(0);
  });
});

describe("formatCliError shapes", () => {
  it("does not treat a non-error object with a code but no message as a coded error", () => {
    expect(formatCliError({ code: "X001" })).toEqual(["An unexpected error occurred."]);
  });
});

describe("GenerateCommand output and failures", () => {
  const options = {
    modelPath: model,
    profileId: "java-spring-clean",
    moduleIds: ["domain"],
    optionAssignments: new Map<string, string>(),
    outputDirectory: undefined as string | undefined,
    dryRun: true,
  };

  it("prints the exact dry-run report, counting only CREATE operations", async () => {
    vi.spyOn(GenerateCommand.prototype, "generate").mockResolvedValueOnce({
      operations: [
        { kind: "CREATE", targetPath: "a.txt", content: "x" },
        { kind: "DELETE", targetPath: "b.txt", content: "" },
        { kind: "CREATE", targetPath: "c.txt", content: "x" },
      ],
    } as never);

    expect(await new GenerateCommand().execute(options)).toBe(0);
    expect(log.mock.calls).toEqual([
      ["Generation plan:"],
      ["  CREATE a.txt"],
      ["  DELETE b.txt"],
      ["  CREATE c.txt"],
      [],
      ["Summary:"],
      ["  Operations: 3"],
      ["  CREATE: 2"],
    ]);
  });

  it("prints nothing when it writes", async () => {
    const writer = vi.fn(async () => undefined);

    expect(await new GenerateCommand(writer).execute({ ...options, dryRun: false, outputDirectory: "generated" })).toBe(0);
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("states that the output option is required", async () => {
    expect(await new GenerateCommand().execute({ ...options, dryRun: false })).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI001: Option '--output' is required unless '--dry-run' is used."]]);
  });

  it("validates the model against its schema before generating", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ccg-generate-mutation-"));
    try {
      const path = join(directory, "model.yaml");
      await writeFile(path, "schemaVersion: \"1.0\"\napplication:\n  name: 5\n", "utf8");

      expect(await new GenerateCommand().execute({ ...options, modelPath: path })).toBe(1);
      expect(error.mock.calls.flat().join("\n")).toContain("Error ");
      expect(log).not.toHaveBeenCalled();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("checks the semantic rules of the model before generating", async () => {
    const directory = await mkdtemp(join(tmpdir(), "ccg-generate-semantic-"));
    try {
      const path = join(directory, "model.yaml");
      const entity = ["  - name: Thing", "    attributes:", "      - name: id", "        type: uuid", "        identifier: true"];
      await writeFile(path, ["schemaVersion: \"1.0\"", "application:", "  name: x", "  namespace: a.b", "entities:", ...entity, ...entity, ""].join("\n"), "utf8");

      expect(await new GenerateCommand().execute({ ...options, modelPath: path })).toBe(1);
      expect(error.mock.calls.flat().join("\n")).toMatch(/Location: /);
      expect(log).not.toHaveBeenCalled();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("rejects a profile without registered producers", async () => {
    vi.spyOn(ProfileResolver.prototype, "resolve").mockResolvedValueOnce({
      id: "unregistered-profile",
      modules: [],
      options: [],
      templatePack: "x",
    } as never);
    vi.spyOn(ModuleResolver.prototype, "resolveAll").mockReturnValueOnce([] as never);
    vi.spyOn(OptionResolver.prototype, "resolve").mockReturnValueOnce({} as never);

    expect(await new GenerateCommand().execute({ ...options, moduleIds: [] })).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI002: Profile/module combination is not supported by this CLI: unregistered-profile."]]);
  });

  it("rejects a module without a registered producer", async () => {
    vi.spyOn(ModuleResolver.prototype, "resolveSelected").mockReturnValueOnce([{ id: "unregistered-module" }] as never);

    expect(await new GenerateCommand().execute(options)).toBe(1);
    expect(error.mock.calls).toEqual([["Error CLI002: Profile/module combination is not supported by this CLI: java-spring-clean/unregistered-module."]]);
  });
});

describe("ValidateCommand output", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "ccg-validate-mutation-"));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  async function validate(content: string): Promise<number> {
    const path = join(directory, "model.yaml");
    await writeFile(path, content, "utf8");
    return (await new ValidateCommand().execute(path)).exitCode;
  }

  it("prints the exact report for a valid model", async () => {
    expect((await new ValidateCommand().execute(model)).exitCode).toBe(0);
    expect(log.mock.calls).toEqual([
      ["Model is valid."],
      ["Application: wallet-service"],
      ["Schema version: 1.0"],
      ["Entities: 1"],
    ]);
  });

  it("prints a root-level schema failure under a slash", async () => {
    expect(await validate("schemaVersion: \"1.0\"\n")).toBe(1);
    expect(error.mock.calls.length).toBeGreaterThan(1);
    expect(error.mock.calls[0]?.[0]).toMatch(/^Error [A-Z]+\d+: /);
    expect(error.mock.calls.slice(1).every(([line]) => /^  [^ ]*: .+/.test(String(line)))).toBe(true);
    expect(error.mock.calls.some(([line]) => String(line).startsWith("  /: "))).toBe(true);
  });

  it("prints a semantic issue with its code, message and location", async () => {
    const content = [
      "schemaVersion: \"1.0\"",
      "application:",
      "  name: x",
      "  namespace: a.b",
      "entities:",
      "  - name: Thing",
      "    attributes:",
      "      - name: id",
      "        type: uuid",
      "        identifier: true",
      "  - name: Thing",
      "    attributes:",
      "      - name: id",
      "        type: uuid",
      "        identifier: true",
      "",
    ].join("\n");

    expect(await validate(content)).toBe(1);
    const lines = error.mock.calls.map(([line]) => String(line));
    expect(lines[0]).toMatch(/^Error [A-Z]+\d+: .+/);
    expect(lines[1]).toMatch(/^  Location: .+/);
  });

  it("reports a thrown non-error as an unexpected error", async () => {
    vi.spyOn(ModelLoader.prototype, "load").mockRejectedValueOnce("boom");

    expect((await new ValidateCommand().execute(model)).exitCode).toBe(1);
    expect(error.mock.calls).toEqual([["An unexpected error occurred."]]);
  });
});
