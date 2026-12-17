import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  ProfileIdentifierMismatchError,
  ProfileNotFoundError,
  ProfileResolver,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

const profileRoot = dirname(dirname(fileURLToPath(new URL(
  "./fixtures/profile-root/mismatch/profile.yaml",
  import.meta.url,
))));

const reader = InMemoryFileSystemReader.fromDirectory(profileRoot);

describe("ProfileResolver", () => {
  it("should report a profile that does not exist", async () => {
    const resolver = new ProfileResolver(profileRoot, reader);

    await expect(resolver.resolve("missing"))
      .rejects.toBeInstanceOf(ProfileNotFoundError);
  });

  it("should reject a manifest whose identifier differs from the request", async () => {
    const resolver = new ProfileResolver(profileRoot, reader);

    await expect(resolver.resolve("mismatch"))
      .rejects.toBeInstanceOf(ProfileIdentifierMismatchError);
  });

  it.each(["..", "../mismatch", "a/b", "a\\b", "mismatch.", "", "a\u0000b", `${"a".repeat(5000)}`.concat("/")])(
    "should reject the unsafe identifier %j before touching the file system",
    async (id) => {
      const exists = vi.fn(async () => true);
      const resolver = new ProfileResolver(profileRoot, { ...reader, exists, read: vi.fn() } as never);

      const error = await resolver.resolve(id).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ProfileNotFoundError);
      expect(exists).not.toHaveBeenCalled();
      expect((error as Error).message.length).toBeLessThan(120);
    },
  );
});
