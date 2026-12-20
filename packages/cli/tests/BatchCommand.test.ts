import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { EventEmitter } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Writable } from "node:stream";

import { describe, expect, it } from "vitest";

import { processBatchLine, runBatch } from "../src/commands/BatchCommand.js";
import { GenerateCommand } from "../src/commands/GenerateCommand.js";

const model = "examples/wallet-service/model.yaml";
const domainArgs = ["generate", model, "--profile", "java-spring-clean", "--module", "domain"];

function request(id: string, args: readonly string[]): string {
  return JSON.stringify({ id, args });
}

describe("batch generation", () => {
  it("returns relationship validation locations in batch errors", async () => {
    const response = await processBatchLine(request("invalid", ["generate", "packages/cli/tests/invalid-relationship.yaml", "--profile", "java-spring-clean", "--dry-run"]));
    expect(response.ok).toBe(false);
    if (!response.ok) {
      expect(response.errors).toContain("  Location: entities[0].relationships[0].target");
      expect(response.errors.join("\n")).toContain("MODEL013");
    }
  });

  it("returns ordered plan metadata without generated content", async () => {
    const response = await processBatchLine(request("domain", [...domainArgs, "--dry-run"]));
    expect(response).toEqual({
      id: "domain",
      ok: true,
      operations: [{
        kind: "CREATE",
        targetPath: "src/main/java/io/github/jtsato/walletservice/domain/Wallet.java",
      }],
      summary: { operations: 1, create: 1 },
    });
  });

  it("isolates malformed, unsupported and generation failures from the next request", async () => {
    const output: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        output.push(String(chunk));
        callback();
      },
    });
    const input = Readable.from([
      "\n",
      "{bad json}\n",
      `${request("nested", ["batch"])}\n`,
      `${request("missing", ["generate", model, "--profile", "absent", "--dry-run"])}\n`,
      `${request("valid", [...domainArgs, "--dry-run"])}\n`,
    ]);
    const exitCode = await runBatch(input, sink);
    const responses = output.join("").trim().split("\n").map((line) => JSON.parse(line));
    expect(exitCode).toBe(1);
    expect(responses).toHaveLength(4);
    expect(responses[0]).toMatchObject({ id: null, ok: false, errors: ["Error CLI001: Invalid JSON request."] });
    expect(responses[1]).toMatchObject({ id: "nested", ok: false, errors: ["Error CLI001: Batch requests support only 'generate'."] });
    expect(responses[2]).toMatchObject({ id: "missing", ok: false });
    expect(responses[3]).toMatchObject({ id: "valid", ok: true, summary: { operations: 1, create: 1 } });
  });

  it("validates request shape and generate options per request", async () => {
    expect(await processBatchLine("[]")).toEqual({ id: null, ok: false, errors: ["Error CLI001: Request must be a JSON object."] });
    expect(await processBatchLine(JSON.stringify({ id: "", args: domainArgs })))
      .toEqual({ id: null, ok: false, errors: ["Error CLI001: Request id must be a non-empty string."] });
    expect(await processBatchLine(JSON.stringify({ id: "args", args: ["generate", 1] })))
      .toEqual({ id: "args", ok: false, errors: ["Error CLI001: Request args must be an array of strings."] });
    expect(await processBatchLine(request("profile", ["generate", model, "--dry-run"])))
      .toEqual({ id: "profile", ok: false, errors: ["Error CLI001: Option '--profile' is required."] });
  });

  it("keeps dry-runs read-only and writes the same bytes as the one-shot path", async () => {
    const batchRoot = await mkdtemp(join(tmpdir(), "ccg-batch-test-"));
    const singleRoot = await mkdtemp(join(tmpdir(), "ccg-single-test-"));
    const relativeFile = "src/main/java/io/github/jtsato/walletservice/domain/Wallet.java";
    try {
      const preview = await processBatchLine(request("preview", [...domainArgs, "--output", batchRoot, "--dry-run"]));
      expect(preview.ok).toBe(true);
      expect(await readdir(batchRoot)).toEqual([]);

      const created = await processBatchLine(request("write", [...domainArgs, "--output", batchRoot]));
      expect(created).toMatchObject({ id: "write", ok: true, summary: { operations: 1, create: 1 } });
      const oneShotPlan = await new GenerateCommand().generate({
        modelPath: model,
        profileId: "java-spring-clean",
        moduleIds: ["domain"],
        optionAssignments: new Map(),
        outputDirectory: singleRoot,
        dryRun: false,
      });
      expect(oneShotPlan.operations).toHaveLength(1);
      expect(await readFile(join(batchRoot, relativeFile)))
        .toEqual(await readFile(join(singleRoot, relativeFile)));

      const collision = await processBatchLine(request("collision", [...domainArgs, "--output", batchRoot]));
      expect(collision.ok).toBe(false);
      if (!collision.ok) expect(collision.errors.join("\n")).toContain("IO002");
    } finally {
      await rm(batchRoot, { recursive: true, force: true });
      await rm(singleRoot, { recursive: true, force: true });
    }
  });

  it("returns zero at EOF after successful requests", async () => {
    const output: string[] = [];
    const sink = new Writable({ write(chunk, _encoding, callback) { output.push(String(chunk)); callback(); } });
    const exitCode = await runBatch(Readable.from([`${request("ok", [...domainArgs, "--dry-run"])}\n`]), sink);
    expect(exitCode).toBe(0);
    expect(output.join("").trim().split("\n")).toHaveLength(1);
  });

  it.each([
    ["SIGINT", 130],
    ["SIGTERM", 143],
  ] as const)("flushes the active response and stops intake on %s", async (signal, expectedCode) => {
    const signals = new EventEmitter();
    const output: string[] = [];
    let handlersAfterFirstSignal = 0;
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        output.push(String(chunk));
        signals.emit(signal);
        handlersAfterFirstSignal = signals.listenerCount(signal);
        signals.emit(signal);
        callback();
      },
    });
    const input = Readable.from([
      `${request("first", [...domainArgs, "--dry-run"])}\n`,
      `${request("second", [...domainArgs, "--dry-run"])}\n`,
    ]);
    expect(await runBatch(input, sink, signals)).toBe(expectedCode);
    expect(handlersAfterFirstSignal).toBe(1);
    expect(signals.listenerCount(signal)).toBe(0);
    expect(output.join("").trim().split("\n").map((line) => JSON.parse(line).id)).toEqual(["first"]);
  });

  it("rejects a transport write error", async () => {
    const sink = new Writable({ write(_chunk, _encoding, callback) { callback(new Error("sink failed")); } });
    sink.on("error", () => undefined);
    await expect(runBatch(
      Readable.from([`${request("first", [...domainArgs, "--dry-run"])}\n`]),
      sink,
      new EventEmitter(),
    )).rejects.toThrow("sink failed");
  });
});
