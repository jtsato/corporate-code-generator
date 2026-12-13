import type { ErrorObject } from "ajv";

import type { ApplicationModelDocument } from "../model/document/ApplicationModelDocument.js";
import { SchemaValidationError } from "./SchemaValidationError.js";

/**
 * A compiled schema validator in Ajv's calling convention: it returns whether
 * the data is valid and leaves the failures in `errors`. It is produced at
 * build time from the JSON schema (see `generate:schema-validator`), so no
 * schema compilation happens at runtime.
 */
export type CompiledSchemaValidator =
  ((data: unknown) => boolean) & {
    errors?: readonly ErrorObject[] | null;
  };

export class SchemaValidator {
  public constructor(
    private readonly validateModel: CompiledSchemaValidator,
  ) {}

  public validate(
    document: unknown,
  ): asserts document is ApplicationModelDocument {
    if (this.validateModel(document)) {
      return;
    }

    const errors: readonly ErrorObject[] =
      this.validateModel.errors ?? [];

    throw new SchemaValidationError(errors);
  }
}
