import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { FilePlanValidationError, type FilePlan } from "@corporate-code-generator/core";

import { NodeFileWriter } from "../src/index.js";

async function withTempRoot(test: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "ccg-file-writer-errors-"));
  try {
    await test(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function malformed(operations: readonly unknown[]): FilePlan {
  return { operations } as unknown as FilePlan;
}

describe("NodeFileWriter error paths", () => {
  it("rejects an empty output root with IO001", async () => {
    await expect(new NodeFileWriter().write(malformed([]), "  "))
      .rejects.toMatchObject({ name: "FileWriteError", code: "IO001" });
  });

  it("rejects unsupported operation kinds with IO003 before any mutation", async () => {
    await withTempRoot(async (root) => {
      const plan = malformed([
        { kind: "CREATE", targetPath: "first.txt", content: "x" },
        { kind: "DELETE", targetPath: "second.txt", content: "" },
      ]);

      await expect(new NodeFileWriter().write(plan, root)).rejects.toMatchObject({
        code: "IO003",
        message: "Unsupported file operation 'DELETE'.",
        targetPath: "second.txt",
        operationIndex: 1,
      });
      await expect(readFile(join(root, "first.txt"))).rejects.toMatchObject({ code: "ENOENT" });
    });
  });

  it("reports an empty target path as FILEPLAN001", async () => {
    await withTempRoot(async (root) => {
      const failure = new NodeFileWriter().write(
        malformed([{ kind: "CREATE", targetPath: "", content: "x" }]),
        root,
      );

      await expect(failure).rejects.toBeInstanceOf(FilePlanValidationError);
      await expect(failure).rejects.toMatchObject({
        issues: [{
          code: "FILEPLAN001",
          message: "File operation target path must not be empty.",
          operationIndex: 0,
        }],
      });
    });
  });

  it("reports a non-empty invalid target path as FILEPLAN003", async () => {
    await withTempRoot(async (root) => {
      await expect(new NodeFileWriter().write(
        malformed([{ kind: "CREATE", targetPath: "/abs.txt", content: "x" }]),
        root,
      )).rejects.toMatchObject({
        issues: [{ code: "FILEPLAN003", operationIndex: 0 }],
      });
    });
  });

  it("rejects a target that already exists as a directory with IO002", async () => {
    await withTempRoot(async (root) => {
      await mkdir(join(root, "taken"));

      await expect(new NodeFileWriter().write(
        malformed([{ kind: "CREATE", targetPath: "taken", content: "x" }]),
        root,
      )).rejects.toMatchObject({ code: "IO002", targetPath: "taken", operationIndex: 0 });
    });
  });

  it("creates missing directories below existing ones and then refuses to overwrite", async () => {
    await withTempRoot(async (root) => {
      await mkdir(join(root, "a", "b"), { recursive: true });
      await writeFile(join(root, "a", "keep.txt"), "keep");

      await new NodeFileWriter().write(
        malformed([{ kind: "CREATE", targetPath: "a/b/c/new.txt", content: "n" }]),
        root,
      );

      expect(await readFile(join(root, "a", "b", "c", "new.txt"), "utf8")).toBe("n");
      expect(await readFile(join(root, "a", "keep.txt"), "utf8")).toBe("keep");

      await expect(new NodeFileWriter().write(
        malformed([{ kind: "CREATE", targetPath: "a/b/c/new.txt", content: "n" }]),
        root,
      )).rejects.toMatchObject({ code: "IO002" });
      expect(await readFile(join(root, "a", "b", "c", "new.txt"), "utf8")).toBe("n");
    });
  });
});
