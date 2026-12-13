import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ProfileLoader, ProfileValidationError } from "../src/index.js";

const base = [
  "id: p",
  "version: 1.0.0",
  "technology:\n  language: java\n  languageVersion: '25'",
  "architecture:\n  style: clean",
  "templatePack:\n  id: tp\n  version: 1.0.0",
  "modules:\n  - id: domain\n    requires: []",
];

describe("ProfileLoader structural validation branches", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "ccg-profile-loader-"));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  async function load(lines: readonly string[]) {
    const path = join(directory, "profile.yaml");
    await writeFile(path, `${lines.join("\n")}\n`, "utf8");
    return new ProfileLoader().load(path);
  }

  async function issuesFor(lines: readonly string[]) {
    try {
      await load(lines);
    } catch (error) {
      expect(error).toBeInstanceOf(ProfileValidationError);
      return (error as ProfileValidationError).issues;
    }
    return expect.fail("Expected profile validation to fail.");
  }

  it("loads declared options", async () => {
    const profile = await load([
      ...base,
      "options:\n  - id: persistence\n    values: [memory, typeorm]\n    default: memory",
    ]);

    expect(profile.options).toEqual([
      { id: "persistence", values: ["memory", "typeorm"], defaultValue: "memory" },
    ]);
  });

  it("rejects a root that is not an object", async () => {
    const issues = await issuesFor(["- a", "- b"]);

    expect(issues[0]).toEqual({ path: "/", message: "must be an object." });
  });

  it("rejects options that are not an array", async () => {
    const issues = await issuesFor([...base, "options: nope"]);

    expect(issues).toEqual([{ path: "options", message: "must be an array." }]);
  });

  it("rejects modules that are not an array", async () => {
    const issues = await issuesFor([...base.slice(0, 5), "modules: nope"]);

    expect(issues).toEqual([{ path: "modules", message: "must be an array." }]);
  });

  it("rejects requires that is not an array", async () => {
    const issues = await issuesFor([
      ...base.slice(0, 5),
      "modules:\n  - id: domain\n    requires: x",
    ]);

    expect(issues).toEqual([{ path: "modules[0].requires", message: "must be an array." }]);
  });

  it("rejects an invalid optional framework", async () => {
    const issues = await issuesFor([
      "id: p",
      "version: 1.0.0",
      "technology:\n  language: java\n  languageVersion: '25'\n  framework: 5",
      ...base.slice(3),
    ]);

    expect(issues).toEqual([
      { path: "technology.framework", message: "must be a non-empty string." },
    ]);
  });

  it("rejects a missing architecture and template pack", async () => {
    const issues = await issuesFor([
      "id: p",
      "version: 1.0.0",
      "technology:\n  language: java\n  languageVersion: '25'",
      "modules: []",
    ]);

    expect(issues.map((issue) => issue.path)).toEqual([
      "architecture",
      "architecture.style",
      "templatePack",
      "templatePack.id",
      "templatePack.version",
    ]);
  });
});
