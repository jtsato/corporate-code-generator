import { join } from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import {
  TemplatePackResolutionError,
  TemplatePackResolver,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

describe("TemplatePackResolver inheritance", () => {
  const root = join("virtual", "ccg-template-pack-resolver");
  let reader: InMemoryFileSystemReader;

  beforeEach(() => {
    reader = new InMemoryFileSystemReader();
  });

  function writePack(id: string, extendsId?: string): void {
    const extendsBlock = extendsId === undefined
      ? ""
      : `extends:\n  id: ${extendsId}\n  version: 1.0.0\n`;
    reader.set(
      join(root, id, "manifest.yaml"),
      `id: ${id}\nversion: 1.0.0\n${extendsBlock}templates: []\n`,
    );
  }

  it("orders the derived directory before the inherited ones", async () => {
    writePack("base");
    writePack("derived", "base");

    const resolved = await new TemplatePackResolver(root, reader).resolve({ id: "derived", version: "1.0.0" });

    expect(resolved.directory).toBe(join(root, "derived"));
    expect(resolved.directories).toEqual([join(root, "derived"), join(root, "base")]);
  });

  it("rejects circular inheritance with TEMPLATE006", async () => {
    writePack("a", "b");
    writePack("b", "a");

    await expect(new TemplatePackResolver(root, reader).resolve({ id: "a", version: "1.0.0" }))
      .rejects.toMatchObject({
        name: "TemplatePackResolutionError",
        code: "TEMPLATE006",
        message: "Circular template pack inheritance: a -> b -> a.",
      });
  });

  it("rejects an inherited pack that is missing with TEMPLATE001", async () => {
    writePack("derived", "ghost");

    const failure = new TemplatePackResolver(root, reader).resolve({ id: "derived", version: "1.0.0" });

    await expect(failure).rejects.toBeInstanceOf(TemplatePackResolutionError);
    await expect(failure).rejects.toMatchObject({
      code: "TEMPLATE001",
      message: "Template pack 'ghost' was not found.",
    });
  });
});
