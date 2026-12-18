import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { WEB_API_REFERENCED_FRAMEWORK_TYPES } from "../src/naming/ReservedNames.js";
import { WEB_API_TYPE_NAMES } from "../src/naming/WebApiTypeNames.js";
import { DOTNET_WEB_SDK_IMPLICIT_USINGS } from "../src/platform/DotNetPlatform.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

const WEB_API_NAMESPACES = [
  "Microsoft.AspNetCore.Builder",
  "Microsoft.AspNetCore.Diagnostics",
  "Microsoft.AspNetCore.Hosting",
  "Microsoft.AspNetCore.Http",
  "Microsoft.AspNetCore.Http.HttpResults",
  "Microsoft.AspNetCore.Mvc.Testing",
  "Microsoft.AspNetCore.Routing",
  "Microsoft.AspNetCore.TestHost",
  "Microsoft.Extensions.Configuration",
  "Microsoft.Extensions.DependencyInjection",
  "Microsoft.Extensions.Hosting",
  "Microsoft.Extensions.Logging",
  "System.Globalization",
  "System.Net.Http.Json",
  "System.Text.Json",
  "System.Text.Json.Serialization",
];

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const packRoot = join(repoRoot, "template-packs", "dotnet-clean-architecture");

function templatesUnder(directory: string): readonly string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? templatesUnder(join(directory, entry.name)) : [join(directory, entry.name)]);
}

// Bootstrap refers to the same framework types and sees the Web SDK's implicit namespaces.
// EF Core's option-specific test factory is intentionally outside this default web API
// framework-name contract: its provider namespaces are not part of the Web API surface.
const templates = [...templatesUnder(join(packRoot, "web-api")), ...templatesUnder(join(packRoot, "bootstrap"))]
  .filter((path) => path.endsWith(".njk") && !path.toLowerCase().includes("efcore"))
  .map((path) => readFileSync(path, "utf8"));

describe("WEB_API_TYPE_NAMES", () => {
  it("holds the 671 type declarations derived from the reference packs and the packages", () => {
    const declarations = [...WEB_API_TYPE_NAMES.values()].reduce((count, namespaces) => count + namespaces.length, 0);

    expect(declarations).toBe(671);
    expect(WEB_API_TYPE_NAMES.size).toBe(666);
  });

  it("only names the sixteen namespaces the generated web API code imports", () => {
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

// The usings of the registrations and of the Bootstrap files come from the template model, not from template text.
const modelUsings = (() => {
  const model = new DotNetApplicationTransformer().transform({
    schemaVersion: "1.0",
    name: "wallet-service",
    namespace: "io.github.jtsato.walletservice",
    entities: [{ name: "Wallet", attributes: [{ name: "id", type: "uuid", required: true, identifier: true }] }],
  });

  return [
    ...model.webApi.registrationsUsings,
    ...model.bootstrap.programUsings,
    ...model.bootstrap.compositionRootTestUsings,
    ...model.bootstrap.openApiDocumentTestUsings,
  ].filter((namespace) => /^(System|Microsoft)\./.test(namespace));
})();

describe("the web API templates", () => {
  it("import or implicitly see exactly the sixteen framework namespaces the derived list covers", () => {
    const imported = new Set([
      ...DOTNET_WEB_SDK_IMPLICIT_USINGS,
      ...modelUsings,
      ...templates.flatMap((template) =>
        [...template.matchAll(/^using ((?:System|Microsoft)\.[A-Za-z.]+);$/gm)].map((match) => match[1] as string)),
    ]);

    expect([...imported].sort()).toEqual([...WEB_API_NAMESPACES].sort());
  });

  it("refer to exactly the 31 framework types the validator guards", () => {
    const referenced = new Set<string>();

    for (const template of templates) {
      const code = template
        .replace(/^using .*;$/gm, "")
        .replace(/"""[\s\S]*?"""/g, "\"\"")
        .replace(/"(?:\\.|[^"\\])*"/g, "\"\"")
        .replace(/\{\{[^}]*\}\}/g, "")
        // Names an object initializer assigns are members of the object, not simple names.
        .replace(/\b[A-Za-z_]\w*(?=\s=[^=])/g, "");

      // A name after a dot is a member (`first.ServiceProvider`), not a simple type name.
      for (const [, token] of code.matchAll(/(?<![.\w])([A-Za-z_]\w*)\b/g)) {
        const name = token as string;

        if (WEB_API_TYPE_NAMES.has(name) || WEB_API_TYPE_NAMES.has(`${name}Attribute`)) referenced.add(name);
      }
    }

    expect([...referenced].sort()).toEqual([...WEB_API_REFERENCED_FRAMEWORK_TYPES.keys()].sort());
  });
});
