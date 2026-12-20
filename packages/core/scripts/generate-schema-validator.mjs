#!/usr/bin/env node
// Generates the standalone (precompiled) Ajv validator for the model schema so
// the CLI does not pay the Ajv schema-compilation cost on every invocation.
// The JSON schema stays the source of truth; the generated file is committed
// and a drift test fails when it is stale. Usage:
//   node packages/core/scripts/generate-schema-validator.mjs
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import Ajv2020Module from "ajv/dist/2020.js";
import standaloneModule from "ajv/dist/standalone/index.js";

const Ajv2020 = Ajv2020Module.default ?? Ajv2020Module;
const standaloneCode = standaloneModule.default ?? standaloneModule;

const schemaRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "schema");
export const versions = ["1.0", "1.1"];
export const validatorPath = join(schemaRoot, "1.0", "model.schema.validator.ts");

const BANNER = `// @ts-nocheck
// GENERATED FILE. Do not edit.
// Source: model.schema.json. Regenerate with \`npm run generate:schema-validator\`.
// The drift test (ModelSchemaValidator.drift.test.ts) fails when this file is stale.
`;

export async function generateModelSchemaValidatorSource(version = "1.0") {
  if (!versions.includes(version)) throw new Error(`Unsupported schema version: ${version}`);
  const schema = JSON.parse(await readFile(join(schemaRoot, version, "model.schema.json"), "utf8"));
  // Options must match the runtime Ajv configuration the drift test compares against.
  const ajv = new Ajv2020({
    allErrors: true,
    strict: true,
    code: { source: true, esm: true },
  });
  const validate = ajv.compile(schema);
  let code = standaloneCode(ajv, validate);

  // Ajv emits CommonJS require() for its runtime helpers even in ESM mode.
  // Hoist them into static imports. Ajv's runtime modules are CommonJS with an
  // `exports.default`; Node hands a default import the whole module.exports
  // while other module loaders unwrap it, so accept both shapes.
  const imports = new Map();
  code = code.replace(
    /require\("(ajv\/dist\/runtime\/\w+)"\)(\.default)?/g,
    (_match, specifier) => {
      const name = `__ajv_${specifier.split("/").pop()}`;
      imports.set(specifier, name);
      return name;
    },
  );
  if (/\brequire\(/.test(code)) {
    throw new Error("Standalone validator still contains an unhandled require() call.");
  }
  const header = [...imports.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([specifier, name]) =>
        `import ${name}Module from "${specifier}.js";\nconst ${name} = ${name}Module.default ?? ${name}Module;`,
    )
    .join("\n");

  return `${BANNER}${header}\n${code.replaceAll("\r\n", "\n")}`;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const version of versions) {
    const path = join(schemaRoot, version, "model.schema.validator.ts");
    await writeFile(path, await generateModelSchemaValidatorSource(version), "utf8");
    console.log(`Wrote ${path}`);
  }
}
