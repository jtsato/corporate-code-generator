import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import modelSchema from "../src/schema/1.0/model.schema.json";

import {
  ModelLoader,
  ModelParser,
  SchemaValidationError,
  SchemaValidator,
  SemanticValidator,
} from "../src/index.js";
import { InMemoryFileSystemReader } from "./support/InMemoryFileSystemReader.js";

describe("Application Model Pipeline", () => {
  it("should load, validate and parse the wallet service model", async () => {
    const modelPath = fileURLToPath(
      new URL(
        "../../../examples/wallet-service/model.yaml",
        import.meta.url,
      ),
    );

    const loader: ModelLoader = new ModelLoader(
      new InMemoryFileSystemReader().set(modelPath, readFileSync(modelPath, "utf8")),
    );
    const validator: SchemaValidator = new SchemaValidator(modelSchema);
    const parser: ModelParser = new ModelParser();

    const document = await loader.load(modelPath);

    validator.validate(document);

    const model = parser.parse(document);

    const semanticValidator: SemanticValidator = new SemanticValidator();
    semanticValidator.validate(model);    

    expect(model).toEqual({
      schemaVersion: "1.0",
      name: "wallet-service",
      namespace: "io.github.jtsato.walletservice",
      entities: [
        {
          name: "Wallet",
          uniqueGroups: [],
          audited: false,
          attributes: [
            {
              name: "id",
              type: "uuid",
              identifier: true,
              required: true,
              unique: false,
            },
            {
              name: "balance",
              type: "decimal",
              identifier: false,
              required: true,
              unique: true,
            },
          ],
        },
      ],
    });
  });

  it("should reject technology-specific primitive types", async () => {
    const modelPath = fileURLToPath(
      new URL("./fixtures/invalid-model.yaml", import.meta.url),
    );

    const loader: ModelLoader = new ModelLoader(
      new InMemoryFileSystemReader().set(modelPath, readFileSync(modelPath, "utf8")),
    );
    const validator: SchemaValidator = new SchemaValidator(modelSchema);

    const document = await loader.load(modelPath);

    expect(() => validator.validate(document))
      .toThrow(SchemaValidationError);
  });
});
