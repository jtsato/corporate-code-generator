import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import Ajv2020Module from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";

import schema from "../src/schema/1.0/model.schema.json";
import standalone from "../src/schema/1.0/model.schema.validator.js";
import {
  generateModelSchemaValidatorSource,
  validatorPath,
} from "../scripts/generate-schema-validator.mjs";

const Ajv2020 = Ajv2020Module.default;
const runtime = new Ajv2020({ allErrors: true, strict: true }).compile(schema);

const validEntity = {
  name: "Wallet",
  attributes: [{ name: "id", type: "uuid", identifier: true }],
};
const validModel = {
  schemaVersion: "1.0",
  application: { name: "wallet-service", namespace: "io.example" },
  entities: [validEntity],
};

const invalidDocuments: Readonly<Record<string, unknown>> = {
  "missing required properties": { schemaVersion: "1.0" },
  "wrong type for application": { ...validModel, application: "wallet" },
  "unknown property": { ...validModel, extra: true },
  "empty string for minLength": {
    ...validModel,
    application: { name: "" },
  },
  "bad enum value": {
    ...validModel,
    entities: [
      { name: "Wallet", attributes: [{ name: "id", type: "UUID" }] },
    ],
  },
  "nested entity error": {
    ...validModel,
    entities: [
      {
        name: "Wallet",
        attributes: [{ name: "id", type: "uuid", unknown: 1 }],
        uniqueGroups: [["a"]],
      },
    ],
  },
  "empty entities": { ...validModel, entities: [] },
  "wrong schemaVersion": { ...validModel, schemaVersion: "2.0" },
  "non-object document": "not a model",
};

describe("precompiled model schema validator", () => {
  it("is in sync with the JSON schema it was generated from", async () => {
    const committed = readFileSync(
      fileURLToPath(new URL("../src/schema/1.0/model.schema.validator.ts", import.meta.url)),
      "utf8",
    ).replace(/\r\n/g, "\n");

    expect(validatorPath).toContain("model.schema.validator.ts");
    expect(await generateModelSchemaValidatorSource()).toBe(committed);
  });

  it("accepts a valid model exactly like the runtime-compiled validator", () => {
    expect(standalone(validModel)).toBe(true);
    expect(runtime(validModel)).toBe(true);
  });

  it.each(Object.entries(invalidDocuments))(
    "reports the same errors as the runtime-compiled validator: %s",
    (_name, document) => {
      const expected = runtime(document);
      const actual = standalone(document);

      expect(actual).toBe(expected);
      expect(actual).toBe(false);
      expect(standalone.errors).toEqual(runtime.errors);
      expect(standalone.errors?.length ?? 0).toBeGreaterThan(0);
    },
  );
});
