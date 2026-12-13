import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  TemplatePackResolutionError,
  TemplatePackResolver,
} from "../src/index.js";

describe("TemplatePackResolver inheritance", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "ccg-template-pack-resolver-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function writePack(id: string, extendsId?: string): Promise<void> {
    await mkdir(join(root, id), { recursive: true });
    const extendsBlock = extendsId === undefined
      ? ""
      : `extends:\n  id: ${extendsId}\n  version: 1.0.0\n`;
    await writeFile(
      join(root, id, "manifest.yaml"),
      `id: ${id}\nversion: 1.0.0\n${extendsBlock}templates: []\n`,
      "utf8",
    );
  }

  it("orders the derived directory before the inherited ones", async () => {
    await writePack("base");
    await writePack("derived", "base");

    const resolved = await new TemplatePackResolver(root).resolve({ id: "derived", version: "1.0.0" });

    expect(resolved.directory).toBe(join(root, "derived"));
    expect(resolved.directories).toEqual([join(root, "derived"), join(root, "base")]);
  });

  it("rejects circular inheritance with TEMPLATE006", async () => {
    await writePack("a", "b");
    await writePack("b", "a");

    await expect(new TemplatePackResolver(root).resolve({ id: "a", version: "1.0.0" }))
      .rejects.toMatchObject({
        name: "TemplatePackResolutionError",
        code: "TEMPLATE006",
        message: "Circular template pack inheritance: a -> b -> a.",
      });
  });

  it("rejects an inherited pack that is missing with TEMPLATE001", async () => {
    await writePack("derived", "ghost");

    const failure = new TemplatePackResolver(root).resolve({ id: "derived", version: "1.0.0" });

    await expect(failure).rejects.toBeInstanceOf(TemplatePackResolutionError);
    await expect(failure).rejects.toMatchObject({
      code: "TEMPLATE001",
      message: "Template pack 'ghost' was not found.",
    });
  });
});
