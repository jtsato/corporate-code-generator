import schema10 from "./1.0/model.schema.json" with { type: "json" };
import validator10 from "./1.0/model.schema.validator.js";

import { SchemaValidator } from "../validation/SchemaValidator.js";

import { UnsupportedSchemaVersionError } from "./UnsupportedSchemaVersionError.js";

const schemas: Readonly<Record<string, object>> = {
  "1.0": schema10,
};

const validators: Readonly<Record<string, SchemaValidator>> = {
  "1.0": new SchemaValidator(validator10),
};

export class ModelSchemaRegistry {
  public async get(
    version: string,
  ): Promise<object> {
    const schema = schemas[version];

    if (!this.isSupported(version) || schema === undefined) {
      throw new UnsupportedSchemaVersionError(version);
    }

    return schema;
  }

  /**
   * Returns the validator precompiled from the schema of `version`, so callers
   * do not pay the Ajv compilation cost.
   */
  public getValidator(
    version: string,
  ): SchemaValidator {
    const validator = validators[version];

    if (!this.isSupported(version) || validator === undefined) {
      throw new UnsupportedSchemaVersionError(version);
    }

    return validator;
  }

  public isSupported(version: string): boolean {
    return version === "1.0";
  }

  public supportedVersions(): readonly string[] {
    return ["1.0"];
  }
}
