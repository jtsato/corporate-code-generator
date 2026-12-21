import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ProfileLoader, ProfileValidationError } from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

const valid = {
  id: "p",
  version: "1.0.0",
  technology: { language: "java", languageVersion: "25" },
  architecture: { style: "clean" },
  modules: [{ id: "domain", requires: [] }],
  templatePack: { id: "tp", version: "1.0.0" },
};

async function loadDocument(document: unknown) {
  const reader = new InMemoryFileSystemReader();
  const path = join("virtual", "profile.yaml");
  reader.set(path, JSON.stringify(document));
  return new ProfileLoader(reader).load(path);
}

async function issuesOf(document: unknown) {
  try {
    await loadDocument(document);
  } catch (error) {
    expect(error).toBeInstanceOf(ProfileValidationError);
    return (error as ProfileValidationError).issues;
  }
  return expect.fail("Expected profile validation to fail.");
}

const notEmpty = "must be a non-empty string.";

describe("ProfileLoader exact validation contract", () => {
  it("reports every missing section of an empty object, in order", async () => {
    expect(await issuesOf({})).toEqual([
      { path: "id", message: notEmpty },
      { path: "version", message: notEmpty },
      { path: "technology", message: "must be an object." },
      { path: "technology.language", message: notEmpty },
      { path: "technology.languageVersion", message: notEmpty },
      { path: "architecture", message: "must be an object." },
      { path: "architecture.style", message: notEmpty },
      { path: "modules", message: "must be an array." },
      { path: "templatePack", message: "must be an object." },
      { path: "templatePack.id", message: notEmpty },
      { path: "templatePack.version", message: notEmpty },
    ]);
  });

  it("reports a root that is not an object before every other issue", async () => {
    const issues = await issuesOf([]);

    expect(issues[0]).toEqual({ path: "/", message: "must be an object." });
    expect(issues).toHaveLength(12);
    expect(issues.slice(1).map((issue) => issue.path)).toEqual([
      "id", "version", "technology", "technology.language", "technology.languageVersion",
      "architecture", "architecture.style", "modules", "templatePack", "templatePack.id", "templatePack.version",
    ]);
  });

  it.each([null, "text", 5, true])("rejects the scalar root %j", async (root) => {
    expect((await issuesOf(root))[0]).toEqual({ path: "/", message: "must be an object." });
  });

  it.each([
    ["id", { ...valid, id: "   " }, [{ path: "id", message: notEmpty }]],
    ["version", { ...valid, version: 5 }, [{ path: "version", message: notEmpty }]],
    ["language", { ...valid, technology: { languageVersion: "25" } }, [{ path: "technology.language", message: notEmpty }]],
    ["languageVersion", { ...valid, technology: { language: "java" } }, [{ path: "technology.languageVersion", message: notEmpty }]],
    ["framework", { ...valid, technology: { ...valid.technology, framework: " " } }, [{ path: "technology.framework", message: notEmpty }]],
    ["style", { ...valid, architecture: {} }, [{ path: "architecture.style", message: notEmpty }]],
    ["pack id", { ...valid, templatePack: { version: "1" } }, [{ path: "templatePack.id", message: notEmpty }]],
    ["pack version", { ...valid, templatePack: { id: "tp" } }, [{ path: "templatePack.version", message: notEmpty }]],
    ["module id", { ...valid, modules: [{ requires: [] }] }, [{ path: "modules[0].id", message: notEmpty }]],
    ["module requires", { ...valid, modules: [{ id: "a" }] }, [{ path: "modules[0].requires", message: "must be an array." }]],
    ["module entry", { ...valid, modules: [{ id: "a", requires: [] }, "text"] }, [
      { path: "modules[1]", message: "must be an object." },
      { path: "modules[1].id", message: notEmpty },
      { path: "modules[1].requires", message: "must be an array." },
    ]],
    ["required entry", { ...valid, modules: [{ id: "a", requires: ["b", " ", 3] }] }, [
      { path: "modules[0].requires[1]", message: notEmpty },
      { path: "modules[0].requires[2]", message: notEmpty },
    ]],
  ])("reports a single invalid %s", async (_name, document, expected) => {
    expect(await issuesOf(document)).toEqual(expected);
  });

  it("rejects a technology, architecture and template pack that are arrays or scalars", async () => {
    const issues = await issuesOf({ ...valid, technology: [], architecture: 5, templatePack: null });

    expect(issues).toEqual([
      { path: "technology", message: "must be an object." },
      { path: "technology.language", message: notEmpty },
      { path: "technology.languageVersion", message: notEmpty },
      { path: "architecture", message: "must be an object." },
      { path: "architecture.style", message: notEmpty },
      { path: "templatePack", message: "must be an object." },
      { path: "templatePack.id", message: notEmpty },
      { path: "templatePack.version", message: notEmpty },
    ]);
  });

  it("keeps the valid modules next to the invalid ones", async () => {
    const issues = await issuesOf({ ...valid, modules: [{ id: "a", requires: [] }, { id: "", requires: [] }] });

    expect(issues).toEqual([{ path: "modules[1].id", message: notEmpty }]);
  });

  it("returns the technology without a framework key when none is declared", async () => {
    const profile = await loadDocument(valid);

    expect(profile.technology).toStrictEqual({ language: "java", languageVersion: "25" });
    expect(Object.keys(profile)).toEqual(["id", "version", "technology", "architecture", "modules", "options", "templatePack"]);
  });

  it("returns the framework and trims nothing", async () => {
    const profile = await loadDocument({ ...valid, technology: { ...valid.technology, framework: " spring " } });

    expect(profile.technology).toStrictEqual({ language: "java", languageVersion: "25", framework: " spring " });
  });

  it("returns the architecture and template pack exactly", async () => {
    const profile = await loadDocument(valid);

    expect(profile.architecture).toStrictEqual({ style: "clean" });
    expect(profile.templatePack).toStrictEqual({ id: "tp", version: "1.0.0" });
    expect(profile.modules).toStrictEqual([{ id: "domain", requires: [] }]);
  });

  it("treats a missing options key as declaring none and a present one as validated", async () => {
    expect((await loadDocument(valid)).options).toStrictEqual([]);
    expect(await issuesOf({ ...valid, options: "x" })).toEqual([{ path: "options", message: "must be an array." }]);
    expect(await issuesOf({ ...valid, options: {} })).toEqual([{ path: "options", message: "must be an array." }]);
  });

  it("validates each option field with its own path", async () => {
    expect(await issuesOf({ ...valid, options: [{}] })).toEqual([
      { path: "options[0].id", message: notEmpty },
      { path: "options[0].values", message: "must be an array." },
      { path: "options[0].default", message: notEmpty },
    ]);
    expect(await issuesOf({ ...valid, options: [{ id: "o", values: ["a"], default: "" }] })).toEqual([
      { path: "options[0].default", message: notEmpty },
    ]);
    expect(await issuesOf({ ...valid, options: ["x"] })).toEqual([
      { path: "options[0]", message: "must be an object." },
      { path: "options[0].id", message: notEmpty },
      { path: "options[0].values", message: "must be an array." },
      { path: "options[0].default", message: notEmpty },
    ]);
  });

  it("drops an option with an empty value list and reports it once", async () => {
    expect(await issuesOf({ ...valid, options: [{ id: "o", values: [], default: "a" }] })).toEqual([
      { path: "options[0].values", message: "must not be empty." },
    ]);
  });

  it("returns only the complete options", async () => {
    const profile = await loadDocument({
      ...valid,
      options: [{ id: "o", values: ["a", "b"], default: "b" }, { id: "p", values: ["x"], default: "x" }],
    });

    expect(profile.options).toStrictEqual([
      { id: "o", values: ["a", "b"], defaultValue: "b" },
      { id: "p", values: ["x"], defaultValue: "x" },
    ]);
  });

  it("omits an option that lacks one field even when the others are present", async () => {
    for (const option of [{ values: ["a"], default: "a" }, { id: "o", default: "a" }, { id: "o", values: ["a"] }]) {
      expect((await issuesOf({ ...valid, options: [option] })).length).toBeGreaterThan(0);
    }
  });

  it("validates capabilities with exact paths and keeps only complete ones", async () => {
    expect(await issuesOf({ ...valid, capabilities: "x" })).toEqual([{ path: "capabilities", message: "must be an array." }]);
    expect(await issuesOf({ ...valid, capabilities: [{}] })).toEqual([
      { path: "capabilities[0].id", message: notEmpty },
      { path: "capabilities[0].modules", message: "must be an array." },
    ]);
    expect(await issuesOf({ ...valid, capabilities: ["x"] })).toEqual([
      { path: "capabilities[0]", message: "must be an object." },
      { path: "capabilities[0].id", message: notEmpty },
      { path: "capabilities[0].modules", message: "must be an array." },
    ]);
    expect(await issuesOf({ ...valid, capabilities: [{ id: "c", modules: ["domain", "ghost", "other"] }] })).toEqual([
      { path: "capabilities[0].modules[1]", message: "references unknown module 'ghost'." },
      { path: "capabilities[0].modules[2]", message: "references unknown module 'other'." },
    ]);
    expect(await issuesOf({ ...valid, capabilities: [{ id: "c", modules: [" "] }] })).toEqual([
      { path: "capabilities[0].modules[0]", message: notEmpty },
    ]);
    expect(await issuesOf({ ...valid, capabilities: [{ modules: ["domain"] }] })).toEqual([
      { path: "capabilities[0].id", message: notEmpty },
    ]);
    expect(await issuesOf({ ...valid, capabilities: [{ id: "c" }] })).toEqual([
      { path: "capabilities[0].modules", message: "must be an array." },
    ]);
  });

  it("does not validate capability modules when the modules themselves are invalid", async () => {
    expect(await issuesOf({ ...valid, modules: "x", capabilities: [{ id: "c", modules: ["anything"] }] })).toEqual([
      { path: "modules", message: "must be an array." },
    ]);
  });

  it("loads capabilities with their module lists", async () => {
    const profile = await loadDocument({ ...valid, capabilities: [{ id: "c", modules: ["domain"] }, { id: "d", modules: [] }] });

    expect(profile.capabilities).toStrictEqual([{ id: "c", modules: ["domain"] }, { id: "d", modules: [] }]);
  });
});
