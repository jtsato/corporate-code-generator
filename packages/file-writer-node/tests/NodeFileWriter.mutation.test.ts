import { mkdtemp, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import * as fsPromises from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";
import type { FilePlan } from "@corporate-code-generator/core";
import * as core from "@corporate-code-generator/core";

import { NodeFileWriter } from "../src/index.js";

vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...original,
    lstat: vi.fn(original.lstat),
    mkdir: vi.fn(original.mkdir),
    writeFile: vi.fn(original.writeFile),
  };
});

vi.mock("@corporate-code-generator/core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@corporate-code-generator/core")>();
  return { ...original, validateFilePlanTargetPath: vi.fn(original.validateFilePlanTargetPath) };
});

const realLstat = (await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises")).lstat;
const realWriteFile = (await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises")).writeFile;
const realValidate = (await vi.importActual<typeof import("@corporate-code-generator/core")>("@corporate-code-generator/core")).validateFilePlanTargetPath;

async function withTempRoot(test: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "ccg-file-writer-mutation-"));
  try {
    await test(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function plan(...targetPaths: string[]): FilePlan {
  return { operations: targetPaths.map((targetPath) => ({ kind: "CREATE", targetPath, content: "x" })) } as unknown as FilePlan;
}

function errnoError(code: string): NodeJS.ErrnoException {
  return Object.assign(new Error(code), { code });
}

afterEach(() => {
  vi.mocked(fsPromises.lstat).mockImplementation(realLstat as typeof fsPromises.lstat);
  vi.mocked(fsPromises.writeFile).mockImplementation(realWriteFile as typeof fsPromises.writeFile);
  vi.mocked(core.validateFilePlanTargetPath).mockImplementation(realValidate);
});

describe("NodeFileWriter write phase", () => {
  it("creates directories recursively and writes with utf8 and exclusive flag", async () => {
    await withTempRoot(async (root) => {
      await new NodeFileWriter().write(plan("a/b/c.txt"), root);

      expect(vi.mocked(fsPromises.mkdir)).toHaveBeenCalledWith(expect.stringContaining("b"), { recursive: true });
      expect(vi.mocked(fsPromises.writeFile)).toHaveBeenLastCalledWith(
        expect.stringContaining("c.txt"),
        "x",
        { encoding: "utf8", flag: "wx" },
      );
      expect(await readFile(join(root, "a", "b", "c.txt"), "utf8")).toBe("x");
    });
  });

  it("reports an EEXIST race during writing as IO002", async () => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.writeFile).mockRejectedValueOnce(errnoError("EEXIST"));

      await expect(new NodeFileWriter().write(plan("a.txt", "b.txt"), root)).rejects.toMatchObject({
        name: "FileWriteError",
        code: "IO002",
        message: "CREATE target already exists.",
        targetPath: "a.txt",
        operationIndex: 0,
      });
    });
  });

  it("reports other filesystem errors during writing as IO004 with the failing operation", async () => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.writeFile)
        .mockImplementationOnce(realWriteFile as typeof fsPromises.writeFile)
        .mockRejectedValueOnce(errnoError("EACCES"));

      await expect(new NodeFileWriter().write(plan("a.txt", "b.txt"), root)).rejects.toMatchObject({
        code: "IO004",
        message: "Filesystem mutation failed.",
        targetPath: "b.txt",
        operationIndex: 1,
      });
    });
  });

  it.each([
    ["an error without a code", new Error("plain")],
    ["a non-error value with an EEXIST code", { code: "EEXIST" }],
    ["a string", "boom"],
  ])("reports %s during writing as IO004", async (_name, thrown) => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.writeFile).mockRejectedValueOnce(thrown);

      await expect(new NodeFileWriter().write(plan("a.txt"), root)).rejects.toMatchObject({
        name: "FileWriteError",
        code: "IO004",
        message: "Filesystem mutation failed.",
        targetPath: "a.txt",
        operationIndex: 0,
      });
    });
  });
});

describe("NodeFileWriter preflight", () => {
  it("reports an existing target with message, path and index", async () => {
    await withTempRoot(async (root) => {
      await writeFile(join(root, "b.txt"), "old");

      await expect(new NodeFileWriter().write(plan("a.txt", "b.txt"), root)).rejects.toMatchObject({
        code: "IO002",
        message: "CREATE target already exists.",
        targetPath: "b.txt",
        operationIndex: 1,
      });
    });
  });

  it("reports an incompatible parent with message, path and index", async () => {
    await withTempRoot(async (root) => {
      await writeFile(join(root, "parent"), "x");

      await expect(new NodeFileWriter().write(plan("ok.txt", "parent/file.txt"), root)).rejects.toMatchObject({
        code: "IO003",
        message: "Parent path is incompatible or unsafe.",
        targetPath: "parent/file.txt",
        operationIndex: 1,
      });
    });
  });

  it("reports the output root failure message", async () => {
    await expect(new NodeFileWriter().write(plan(), join(tmpdir(), "ccg-missing-root-mutation"))).rejects.toMatchObject({
      code: "IO001",
      message: "Output root must exist and be a directory.",
      targetPath: undefined,
      operationIndex: undefined,
    });
    await expect(new NodeFileWriter().write(plan(), " ")).rejects.toMatchObject({
      code: "IO001",
      message: "Output root must exist and be a directory.",
    });
  });

  it("reports a whitespace-only target path as FILEPLAN001", async () => {
    await withTempRoot(async (root) => {
      await expect(new NodeFileWriter().write(plan("   "), root)).rejects.toMatchObject({
        issues: [{ code: "FILEPLAN001", operationIndex: 0 }],
      });
    });
  });

  it("reports unexpected inspection errors of the target as IO004", async () => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) => {
        return path.endsWith("a.txt") ? Promise.reject(errnoError("EACCES")) : realLstat(path);
      }) as typeof fsPromises.lstat);

      await expect(new NodeFileWriter().write(plan("a.txt"), root)).rejects.toMatchObject({
        code: "IO004",
        message: "Unable to inspect CREATE target.",
        targetPath: "a.txt",
        operationIndex: 0,
      });
    });
  });

  it.each([
    ["an error without a code", new Error("plain")],
    ["a non-error value", { code: "ENOENT" }],
    ["a string", "boom"],
  ])("treats %s while inspecting the target as IO004", async (_name, thrown) => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) =>
        path.endsWith("a.txt") ? Promise.reject(thrown) : realLstat(path)) as typeof fsPromises.lstat);

      await expect(new NodeFileWriter().write(plan("a.txt"), root)).rejects.toMatchObject({
        code: "IO004",
        message: "Unable to inspect CREATE target.",
      });
    });
  });

  it("reports unexpected inspection errors of a parent as IO004", async () => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) =>
        path.endsWith("dir") ? Promise.reject(errnoError("EACCES")) : realLstat(path)) as typeof fsPromises.lstat);

      await expect(new NodeFileWriter().write(plan("dir/a.txt"), root)).rejects.toMatchObject({
        code: "IO004",
        message: "Unable to inspect parent path.",
        targetPath: "dir/a.txt",
        operationIndex: 0,
      });
    });
  });

  it.each([
    ["an error without a code", new Error("plain")],
    ["a non-error value", { code: "ENOENT" }],
    ["a string", "boom"],
  ])("treats %s while inspecting a parent as IO004", async (_name, thrown) => {
    await withTempRoot(async (root) => {
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) =>
        path.endsWith("dir") ? Promise.reject(thrown) : realLstat(path)) as typeof fsPromises.lstat);

      await expect(new NodeFileWriter().write(plan("dir/a.txt"), root)).rejects.toMatchObject({
        code: "IO004",
        message: "Unable to inspect parent path.",
      });
    });
  });

  it("creates missing nested parents and accepts names that merely start with two dots", async () => {
    await withTempRoot(async (root) => {
      await new NodeFileWriter().write(plan("..hidden/x/file.txt", "..rc"), root);

      expect((await stat(join(root, "..hidden", "x", "file.txt"))).isFile()).toBe(true);
      expect((await stat(join(root, "..rc"))).isFile()).toBe(true);
    });
  });

  it("walks a missing ancestor chain up to the root without escaping it", async () => {
    await withTempRoot(async (root) => {
      const inspected: string[] = [];
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) => {
        inspected.push(path);
        return realLstat(path);
      }) as typeof fsPromises.lstat);

      await new NodeFileWriter().write(plan("a/b/c/d.txt"), root);

      expect(inspected.some((path) => path.endsWith(join("a", "b", "c")))).toBe(true);
      expect(inspected.some((path) => path.endsWith(join("a", "b")))).toBe(true);
      expect(inspected.some((path) => path.endsWith(join("a")))).toBe(true);
    });
  });
});

describe("NodeFileWriter ancestor walk", () => {
  it("stops with IO003 when the parent is not below the root", async () => {
    await withTempRoot(async (root) => {
      const writer = new NodeFileWriter() as unknown as {
        validateAncestors(root: string, parent: string, operation: unknown, operationIndex: number): Promise<void>;
      };
      const operation = { kind: "CREATE", targetPath: "x/y.txt", content: "" };

      await expect(writer.validateAncestors(join(root, "inside"), root, operation, 3)).rejects.toMatchObject({
        name: "FileWriteError",
        code: "IO003",
        message: "Target path escapes output root.",
        targetPath: "x/y.txt",
        operationIndex: 3,
      });
    });
  });
});

describe("NodeFileWriter defensive escape check", () => {
  // The target path validator rejects traversal, so the writer's own check is only reachable when the validator is bypassed.
  const bypass = (): void => {
    vi.mocked(core.validateFilePlanTargetPath).mockReturnValue(undefined);
  };

  it.each(["..", "../x", "a/../..", "a/..", "."])("rejects the unvalidated path %s as IO003", async (targetPath) => {
    await withTempRoot(async (root) => {
      bypass();
      const inspected: string[] = [];
      vi.mocked(fsPromises.lstat).mockImplementation(((path: string) => {
        inspected.push(path);
        return realLstat(path);
      }) as typeof fsPromises.lstat);

      await expect(new NodeFileWriter().write(plan("ok.txt", targetPath), root)).rejects.toMatchObject({
        name: "FileWriteError",
        code: "IO003",
        message: "Target path escapes output root.",
        targetPath,
        operationIndex: 1,
      });
      // The target check fails first; the ancestor walk must not start outside the root.
      const realRoot = await realpath(root);
      expect(inspected.every((path) => path.startsWith(root) || path.startsWith(realRoot))).toBe(true);
    });
  });

  it.runIf(process.platform === "win32")("rejects a backslash traversal on Windows as IO003", async () => {
    await withTempRoot(async (root) => {
      bypass();

      await expect(new NodeFileWriter().write(plan("..\\x"), root)).rejects.toMatchObject({
        code: "IO003",
        message: "Target path escapes output root.",
      });
    });
  });

  it("keeps a name that starts with two dots inside the root", async () => {
    await withTempRoot(async (root) => {
      bypass();

      await new NodeFileWriter().write(plan("..name/file.txt"), root);

      expect((await stat(join(root, "..name", "file.txt"))).isFile()).toBe(true);
    });
  });
});
