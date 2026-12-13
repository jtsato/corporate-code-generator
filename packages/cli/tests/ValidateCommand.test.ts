import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ValidateCommand } from "../src/commands/ValidateCommand.js";

describe("ValidateCommand", () => {
  let directory: string;
  let log: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "ccg-validate-command-"));
    log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(async () => {
    log.mockRestore();
    error.mockRestore();
    await rm(directory, { recursive: true, force: true });
  });

  async function run(content: string) {
    const path = join(directory, "model.yaml");
    await writeFile(path, content, "utf8");
    const result = await new ValidateCommand().execute(path);
    return {
      result,
      out: log.mock.calls.flat().join("\n"),
      err: error.mock.calls.flat().join("\n"),
    };
  }

  it("reports a valid model", async () => {
    const result = await new ValidateCommand().execute("examples/wallet-service/model.yaml");

    expect(result.exitCode).toBe(0);
    const out = log.mock.calls.flat().join("\n");
    expect(out).toContain("Model is valid.");
    expect(out).toContain("Application: wallet-service");
    expect(out).toContain("Schema version: 1.0");
    expect(error).not.toHaveBeenCalled();
  });

  it("fails with MODEL code when the schema version is missing", async () => {
    const { result, err } = await run("application:\n  name: x\n");

    expect(result.exitCode).toBe(1);
    expect(err).toBe("Error MODEL005: Application model does not declare a valid schemaVersion.");
  });

  it("fails on an unsupported schema version", async () => {
    const { result, err } = await run('schemaVersion: "99.0"\napplication:\n  name: x\n');

    expect(result.exitCode).toBe(1);
    expect(err).toContain("99.0");
  });

  it("lists schema validation errors with their instance paths", async () => {
    const { result, err } = await run('schemaVersion: "1.0"\napplication:\n  name: x\nentities: nope\n');

    expect(result.exitCode).toBe(1);
    expect(err).toBe(
      "Error MODEL001: Application model failed structural validation.\n  /entities: must be array",
    );
  });

  it("lists semantic issues with their location", async () => {
    const { result, err } = await run("schemaVersion: \"1.0\"\n" + [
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
    ].join("\n"));

    expect(result.exitCode).toBe(1);
    expect(err).toContain("Location: ");
  });

  it("reports a missing file as a plain error", async () => {
    const result = await new ValidateCommand().execute(join(directory, "missing.yaml"));

    expect(result.exitCode).toBe(1);
    const err = error.mock.calls.flat().join("\n");
    expect(err).toMatch(/^Error: ENOENT: no such file or directory/);
    expect(err).toContain("missing.yaml");
  });
});
