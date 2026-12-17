import {
  describe,
  expect,
  it,
} from "vitest";

import {
  SimpleOutputPathResolver,
} from "../src/index.js";

describe("SimpleOutputPathResolver", () => {
  it("should resolve simple placeholders", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(resolver.resolve("src/{{ packagePath }}/{{ className }}.java", {
      packagePath: "io/company",
      className: "Wallet",
    })).toBe("src/io/company/Wallet.java");
  });

  it("should resolve whitespace and multiple placeholders deterministically", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(resolver.resolve("src/{{packagePath}}/{{ className }}.java", {
      packagePath: "io/company",
      className: "Wallet",
    })).toBe("src/io/company/Wallet.java");
  });

  it("should reject missing variables", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(() => resolver.resolve("src/{{ className }}.java", {})).toThrow("Missing output variable 'className'.");
  });

  it("should reject unsupported syntax", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(() => resolver.resolve("src/{{ foo.bar }}.java", { "foo.bar": "x" }))
      .toThrow("Output pattern contains unsupported placeholder syntax.");
  });

  it("should reject absolute paths and traversals in patterns", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(() => resolver.resolve("/src/{{ className }}.java", {
      className: "Wallet",
    })).toThrow("Output path must be relative.");
    expect(() => resolver.resolve("src/{{ packagePath }}/../safe.java", {
      packagePath: "io/company",
    })).toThrow("Output path must not contain traversal segments.");
  });

  it("should reject traversal introduced by a variable", () => {
    const resolver = new SimpleOutputPathResolver();

    expect(() => resolver.resolve("src/{{ packagePath }}/Wallet.java", {
      packagePath: "../../outside",
    })).toThrow("Output path must not contain traversal segments.");
  });

  it.each(["constructor", "toString", "__proto__", "hasOwnProperty"])(
    "should not read the inherited property %s as an output variable",
    (identifier) => {
      expect(() => new SimpleOutputPathResolver().resolve(`src/{{ ${identifier} }}.java`, {}))
        .toThrow(`Missing output variable '${identifier}'.`);
    },
  );

  it("should read an own property named like an inherited one", () => {
    expect(new SimpleOutputPathResolver().resolve("src/{{ constructor }}.java", { constructor: "Wallet" }))
      .toBe("src/Wallet.java");
  });

  it.each([
    ["a//b", "Output path must not contain empty segments."],
    ["a<b", "Output path must not contain characters that are invalid on Windows (< > : \" | ? *)."],
    ["src/aux/x", "Output path must not contain the reserved Windows device name 'aux'."],
  ])("should reject the unportable resolved path %j", (resolved, message) => {
    expect(() => new SimpleOutputPathResolver().resolve("{{ value }}", { value: resolved })).toThrow(message);
  });

  it("should reject an unportable output pattern before resolving it", () => {
    expect(() => new SimpleOutputPathResolver().resolve("src/{{ x }}/con.txt", { x: "a" }))
      .toThrow("reserved Windows device name 'con'");
  });

  it("should reject an empty variable that leaves an empty segment", () => {
    expect(() => new SimpleOutputPathResolver().resolve("src/{{ x }}/Wallet.java", { x: "" }))
      .toThrow("Output path must not contain empty segments.");
  });
});
