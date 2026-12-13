import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NodeFileSystemReader } from "../src/index.js";

async function withTempRoot(test: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "ccg-file-reader-"));
  try { await test(root); } finally { await rm(root, { recursive: true, force: true }); }
}

describe("NodeFileSystemReader", () => {
  it("reads UTF-8 text", async () => {
    await withTempRoot(async (root) => {
      await writeFile(join(root, "a.txt"), "café", "utf8");
      await expect(new NodeFileSystemReader().readText(join(root, "a.txt"))).resolves.toBe("café");
    });
  });

  it("reports files and directories as existing", async () => {
    await withTempRoot(async (root) => {
      await mkdir(join(root, "dir"));
      await writeFile(join(root, "dir", "a.txt"), "x", "utf8");
      const reader = new NodeFileSystemReader();
      await expect(reader.exists(join(root, "dir", "a.txt"))).resolves.toBe(true);
      await expect(reader.exists(join(root, "dir"))).resolves.toBe(true);
    });
  });

  it("reports a missing path as not existing", async () => {
    await withTempRoot(async (root) => {
      await expect(new NodeFileSystemReader().exists(join(root, "missing"))).resolves.toBe(false);
    });
  });

  it("rejects reading a missing file with the unwrapped ENOENT error", async () => {
    await withTempRoot(async (root) => {
      await expect(new NodeFileSystemReader().readText(join(root, "missing.txt")))
        .rejects.toMatchObject({ code: "ENOENT" });
    });
  });
});
