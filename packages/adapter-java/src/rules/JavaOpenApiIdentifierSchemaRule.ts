import type { PrimitiveType } from "@corporate-code-generator/core";

export interface JavaOpenApiIdentifierSchema {
  readonly type: string;
  /** Empty when the OpenAPI type carries no format. */
  readonly format: string;
}

/**
 * OpenAPI schema of an identifier path parameter, from the semantic identifier type.
 * The generated Api documents it and the generated OpenAPI smoke test asserts it, so
 * both read this one decision.
 */
export function resolveOpenApiIdentifierSchema(type: PrimitiveType): JavaOpenApiIdentifierSchema {
  switch (type) {
    case "uuid": return { type: "string", format: "uuid" };
    case "string": return { type: "string", format: "" };
    case "int32": return { type: "integer", format: "int32" };
    case "int64": return { type: "integer", format: "int64" };
    case "boolean": return { type: "boolean", format: "" };
    case "decimal": return { type: "number", format: "" };
    case "date": return { type: "string", format: "date" };
    case "datetime": return { type: "string", format: "date-time" };
    default:
      throw new Error(`Unsupported OpenAPI identifier type '${String(type)}'.`);
  }
}

/** The attributes of the `@Schema(...)` annotation, for example `type = "string", format = "uuid"`. */
export function openApiIdentifierSchemaAttributes(type: PrimitiveType): string {
  const schema = resolveOpenApiIdentifierSchema(type);
  return schema.format === ""
    ? `type = "${schema.type}"`
    : `type = "${schema.type}", format = "${schema.format}"`;
}
