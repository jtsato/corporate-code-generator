import schema10 from "./1.0/model.schema.json" with { type: "json" };

import { UnsupportedSchemaVersionError } from "./UnsupportedSchemaVersionError.js";

const schemas: Readonly<Record<string, object>> = {
  "1.0": schema10,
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

  public isSupported(version: string): boolean {
    return version === "1.0";
  }

  public supportedVersions(): readonly string[] {
    return ["1.0"];
  }
}
