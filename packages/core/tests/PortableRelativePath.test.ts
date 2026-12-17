import { describe, expect, it } from "vitest";

import { validatePortableRelativePath } from "../src/index.js";

const subject = "Test path";

describe("validatePortableRelativePath", () => {
  it.each([
    "src/main/java/io/Wallet.java",
    ".github/workflows/ci.yml",
    ".gitignore",
    "src/a.b/c-d_e/File.name.ts",
    "COM10/file.txt",
    "CONSOLE/file.txt",
    "a.con/file",
    "x/nulled.txt",
    "src/{{ packagePath }}/{{ className }}.java",
  ])("should accept %s", (path) => {
    expect(validatePortableRelativePath(path, subject)).toBeUndefined();
  });

  it.each([
    ["", "Test path must not be empty."],
    ["   ", "Test path must not be empty."],
    ["/etc/passwd", "Test path must be relative."],
    ["C:/x", "Test path must be relative."],
    ["a\\b", "Test path must use POSIX separators."],
    ["a/./b", "Test path must not contain traversal segments."],
    ["a/../b", "Test path must not contain traversal segments."],
    ["a//b", "Test path must not contain empty segments."],
    ["a/b/", "Test path must not contain empty segments."],
    ["a/b.", "Test path must not contain a segment ending in '.' or a space."],
    ["a./b", "Test path must not contain a segment ending in '.' or a space."],
    ["a/b ", "Test path must not contain a segment ending in '.' or a space."],
  ])("should reject %j", (path, message) => {
    expect(validatePortableRelativePath(path, subject)).toBe(message);
  });

  it.each(["\u0000", "\u001f", "\u007f", "\n", "\t"])(
    "should reject the control character %j without echoing it",
    (character) => {
      const message = validatePortableRelativePath(`a${character}b`, subject);

      expect(message).toBe("Test path must not contain control characters.");
    },
  );

  it("should accept the first printable character", () => {
    expect(validatePortableRelativePath("a b/c", subject)).toBeUndefined();
  });

  it.each(["<", ">", ":", "\"", "|", "?", "*"])(
    "should reject the Windows-invalid character %s",
    (character) => {
      expect(validatePortableRelativePath(`src/a${character}b`, subject)).toBe(
        "Test path must not contain characters that are invalid on Windows (< > : \" | ? *).",
      );
    },
  );

  it.each([
    "CON", "con", "PRN", "AUX", "NUL", "COM1", "com9", "LPT1", "lpt9",
    "con.txt", "NUL.tar.gz", "Aux.java",
  ])("should reject the reserved device name %s in any segment", (name) => {
    const base = name.split(".")[0];

    expect(validatePortableRelativePath(`src/${name}/x`, subject)).toBe(
      `Test path must not contain the reserved Windows device name '${base}'.`,
    );
    expect(validatePortableRelativePath(`src/x/${name}`, subject)).toBe(
      `Test path must not contain the reserved Windows device name '${base}'.`,
    );
  });

  it.each(["COM0", "LPT0", "COM", "CON1", "PRNT"])("should accept %s, which is not a device name", (name) => {
    expect(validatePortableRelativePath(`src/${name}`, subject)).toBeUndefined();
  });
});
