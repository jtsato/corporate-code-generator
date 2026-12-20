import type { PrimitiveType } from "@corporate-code-generator/core";

export interface IdentifierRejectionFixture {
  /** Whether the identifier Java type parses a textual path binding and rejects unparseable values. */
  readonly requiresParsing: boolean;
  /** JSON value that violates the identifier's contract without relying on a string parse failure. */
  readonly invalidJsonLiteral: string;
  /** Path text that makes a parsing identifier fail conversion; unused for string identifiers. */
  readonly invalidPathLiteral: string;
}

export function resolveIdentifierRejectionFixture(type: PrimitiveType): IdentifierRejectionFixture {
  switch (type) {
    case "string":
      return { requiresParsing: false, invalidJsonLiteral: "[]", invalidPathLiteral: "" };
    case "boolean":
      return rejection("not-a-boolean");
    case "int32":
    case "int64":
      return rejection("not-a-number");
    case "decimal":
      return rejection("not-a-decimal");
    case "uuid":
      return rejection("not-a-uuid");
    case "date":
      return rejection("not-a-date");
    case "datetime":
      return rejection("not-a-datetime");
  }
}

function rejection(invalidPathLiteral: string): IdentifierRejectionFixture {
  return {
    requiresParsing: true,
    invalidJsonLiteral: JSON.stringify(invalidPathLiteral),
    invalidPathLiteral,
  };
}
