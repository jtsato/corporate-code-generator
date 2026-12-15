import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { WEB_API_REFERENCED_FRAMEWORK_TYPES } from "../src/naming/ReservedNames.js";
import { WEB_API_TYPE_NAMES } from "../src/naming/WebApiTypeNames.js";

const WEB_API_NAMESPACES = [
  "Microsoft.AspNetCore.Builder",
  "Microsoft.AspNetCore.Diagnostics",
  "Microsoft.AspNetCore.Hosting",
  "Microsoft.AspNetCore.Http",
  "Microsoft.AspNetCore.Http.HttpResults",
  "Microsoft.AspNetCore.Routing",
  "Microsoft.AspNetCore.TestHost",
  "Microsoft.Extensions.DependencyInjection",
  "Microsoft.Extensions.Logging",
  "System.Globalization",
  "System.Text.Json",
  "System.Text.Json.Serialization",
];

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const webApiPack = join(repoRoot, "template-packs", "dotnet-clean-architecture", "web-api");

function templatesUnder(directory: string): readonly string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? templatesUnder(join(directory, entry.name)) : [join(directory, entry.name)]);
}

const templates = templatesUnder(webApiPack)
  .filter((path) => path.endsWith(".njk"))
  .map((path) => readFileSync(path, "utf8"));

describe("WEB_API_TYPE_NAMES", () => {
  it("holds the 594 type declarations derived from the reference packs and the test host", () => {
    const declarations = [...WEB_API_TYPE_NAMES.values()].reduce((count, namespaces) => count + namespaces.length, 0);

    expect(declarations).toBe(594);
    expect(WEB_API_TYPE_NAMES.size).toBe(593);
  });

  it("only names the twelve namespaces the generated web API code imports", () => {
    const namespaces = new Set([...WEB_API_TYPE_NAMES.values()].flat());

    expect([...namespaces].sort()).toEqual([...WEB_API_NAMESPACES].sort());
  });

  it("is sorted ordinally by name, and each name lists its namespaces in ordinal order", () => {
    const names = [...WEB_API_TYPE_NAMES.keys()];
    const ordinal = (left: string, right: string): number => (left < right ? -1 : left > right ? 1 : 0);

    expect(names).toEqual([...names].sort(ordinal));
    for (const [name, namespaces] of WEB_API_TYPE_NAMES) {
      expect(namespaces, name).toEqual([...namespaces].sort(ordinal));
    }
  });

  it("lists a type that two of the namespaces declare under both", () => {
    expect(WEB_API_TYPE_NAMES.get("WebHostBuilderExtensions")).toEqual([
      "Microsoft.AspNetCore.Hosting",
      "Microsoft.AspNetCore.TestHost",
    ]);
  });

  it.each([
    ["TypedResults", ["Microsoft.AspNetCore.Http"]],
    ["Created", ["Microsoft.AspNetCore.Http.HttpResults"]],
    ["Ok", ["Microsoft.AspNetCore.Http.HttpResults"]],
    ["HttpResponse", ["Microsoft.AspNetCore.Http"]],
    ["CultureInfo", ["System.Globalization"]],
    ["JsonSerializer", ["System.Text.Json"]],
    ["JsonPropertyNameAttribute", ["System.Text.Json.Serialization"]],
    ["ServiceCollection", ["Microsoft.Extensions.DependencyInjection"]],
  ])("maps %s to %j", (name, namespaces) => {
    expect(WEB_API_TYPE_NAMES.get(name)).toEqual(namespaces);
  });

  it("does not list a name the web API namespaces do not declare", () => {
    expect(WEB_API_TYPE_NAMES.get("Wallet")).toBeUndefined();
  });
});

describe("the web API templates", () => {
  it("import exactly the twelve framework namespaces the derived list covers", () => {
    const imported = new Set(
      templates.flatMap((template) =>
        [...template.matchAll(/^using ((?:System|Microsoft)\.[A-Za-z.]+);$/gm)].map((match) => match[1] as string)),
    );

    expect([...imported].sort()).toEqual([...WEB_API_NAMESPACES].sort());
  });

  it("refer to exactly the 27 framework types the validator guards", () => {
    const referenced = new Set<string>();

    for (const template of templates) {
      const code = template
        .replace(/^using .*;$/gm, "")
        .replace(/"""[\s\S]*?"""/g, "\"\"")
        .replace(/"(?:\\.|[^"\\])*"/g, "\"\"")
        .replace(/\{\{[^}]*\}\}/g, "")
        // Names an object initializer assigns are members of the object, not simple names.
        .replace(/\b[A-Za-z_]\w*(?=\s=[^=])/g, "");

      for (const [, token] of code.matchAll(/\b([A-Za-z_]\w*)\b/g)) {
        const name = token as string;

        if (WEB_API_TYPE_NAMES.has(name) || WEB_API_TYPE_NAMES.has(`${name}Attribute`)) referenced.add(name);
      }
    }

    expect([...referenced].sort()).toEqual([...WEB_API_REFERENCED_FRAMEWORK_TYPES.keys()].sort());
  });
});
