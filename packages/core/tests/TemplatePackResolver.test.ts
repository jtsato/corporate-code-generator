import { fileURLToPath } from "node:url";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  TemplatePackResolver,
  TemplatePackResolutionError,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

describe("TemplatePackResolver", () => {
  it("should resolve a local template pack", async () => {
    const resolver = new TemplatePackResolver(
      fixturePath("template-pack-root"),
      readerFor("template-pack-root"),
    );

    const resolved = await resolver.resolve({
      id: "java-spring-clean",
      version: "0.1.0",
    });

    expect(resolved.templatePack.id).toBe("java-spring-clean");
    expect(resolved.templatePack.version).toBe("0.1.0");
  });

  it("should reject a missing template pack", async () => {
    const resolver = new TemplatePackResolver(fixturePath("template-pack-root"), readerFor("template-pack-root"));

    await expect(resolver.resolve({ id: "missing-pack", version: "0.1.0" }))
      .rejects.toBeInstanceOf(TemplatePackResolutionError);
  });

  it("should reject a different requested version", async () => {
    const resolver = new TemplatePackResolver(fixturePath("template-pack-root"), readerFor("template-pack-root"));

    try {
      await resolver.resolve({ id: "java-spring-clean", version: "9.0.0" });
      expect.fail("Expected template pack resolution to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(TemplatePackResolutionError);
      expect((error as TemplatePackResolutionError).code).toBe("TEMPLATE004");
    }
  });

  it("should reject an identifier mismatch", async () => {
    const resolver = new TemplatePackResolver(
      fixturePath("template-pack-id-mismatch"),
      readerFor("template-pack-id-mismatch"),
    );

    try {
      await resolver.resolve({ id: "java-spring-clean", version: "0.1.0" });
      expect.fail("Expected template pack resolution to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(TemplatePackResolutionError);
      expect((error as TemplatePackResolutionError).code).toBe("TEMPLATE003");
    }
  });

  it.each(["..", "../java-spring-clean", "a/b", "a\\b", "java-spring-clean.", "", "a\u0000b"])(
    "should reject the unsafe pack id %j with TEMPLATE001 before touching the file system",
    async (id) => {
      const exists = vi.fn(async () => true);
      const resolver = new TemplatePackResolver(
        fixturePath("template-pack-root"),
        { exists, read: vi.fn() } as never,
      );

      const error = await resolver.resolve({ id, version: "0.1.0" }).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(TemplatePackResolutionError);
      expect((error as TemplatePackResolutionError).code).toBe("TEMPLATE001");
      expect(exists).not.toHaveBeenCalled();
    },
  );

  it("should name an unsafe pack id without echoing control characters or its full length", async () => {
    const resolver = new TemplatePackResolver(fixturePath("template-pack-root"), readerFor("template-pack-root"));

    await expect(resolver.resolve({ id: `../${"x".repeat(100)}\u001b`, version: "0.1.0" })).rejects.toThrow(
      `Template pack '../${"x".repeat(45)}...' was not found.`,
    );
  });
});

function readerFor(fileName: string): InMemoryFileSystemReader {
  return InMemoryFileSystemReader.fromDirectory(fixturePath(fileName));
}

function fixturePath(fileName: string): string {
  return fileURLToPath(new URL(
    `./fixtures/${fileName}`,
    import.meta.url,
  ));
}
