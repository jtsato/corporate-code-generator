import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * The texts of the same fixed sample values CSharpSampleValueResolver builds, as
 * the generated web API tests send and expect them: JSON text for a request or
 * response body, and route text for a path segment. Fixed on purpose: a test
 * input must not depend on the clock, on randomness or on the machine that
 * generated it.
 */
export class JsonSampleValueResolver {
  /** The JSON text of a value in a request or response body. */
  public resolve(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample\"";

      case "boolean":
        return "true";

      case "int32":
      case "int64":
        return "1";

      case "decimal":
        return "1.5";

      case "uuid":
        return "\"00000000-0000-4000-8000-000000000001\"";

      case "date":
        return "\"2025-01-01\"";

      case "datetime":
        return "\"2025-01-01T00:00:00+00:00\"";
    }
  }

  /** The JSON text of the second sample value (see CSharpSampleValueResolver.resolveSecond) in a body. */
  public resolveSecond(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample-2\"";

      case "boolean":
        return "false";

      case "int32":
      case "int64":
        return "2";

      case "decimal":
        return "2.5";

      case "uuid":
        return "\"00000000-0000-4000-8000-000000000002\"";

      case "date":
        return "\"2025-01-02\"";

      case "datetime":
        return "\"2025-01-02T00:00:00+00:00\"";
    }
  }

  /** The text of a value in a path segment; an offset date time is URI-escaped. */
  public resolveRoute(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "sample";

      case "boolean":
        return "true";

      case "int32":
      case "int64":
        return "1";

      case "decimal":
        return "1.5";

      case "uuid":
        return "00000000-0000-4000-8000-000000000001";

      case "date":
        return "2025-01-01";

      case "datetime":
        return "2025-01-01T00%3A00%3A00%2B00%3A00";
    }
  }

  /** The text of the second sample value (see CSharpSampleValueResolver.resolveSecond) in a query or path. */
  public resolveSecondRoute(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "sample-2";

      case "boolean":
        return "false";

      case "int32":
      case "int64":
        return "2";

      case "decimal":
        return "2.5";

      case "uuid":
        return "00000000-0000-4000-8000-000000000002";

      case "date":
        return "2025-01-02";

      case "datetime":
        return "2025-01-02T00%3A00%3A00%2B00%3A00";
    }
  }

  /**
   * A JSON value the type's property rejects: text where a number, boolean, uuid
   * or date is expected, and an array where text is expected.
   */
  public resolveMistyped(type: PrimitiveType): string {
    return type === "string" ? "[\"rejected-value\"]" : "\"rejected-value\"";
  }

  /** The JSON text of the third sample value (see CSharpSampleValueResolver.resolveThird) in a body. */
  public resolveThird(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample-3\"";

      case "boolean":
        return "true";

      case "int32":
        return "3";

      case "int64":
        return "3";

      case "decimal":
        return "3.5";

      case "uuid":
        return "\"00000000-0000-4000-8000-000000000003\"";

      case "date":
        return "\"2025-01-03\"";

      case "datetime":
        return "\"2025-01-03T00:00:00+00:00\"";
    }
  }

  /** The text of the third sample value in a path segment. */
  public resolveThirdRoute(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "sample-3";

      case "boolean":
        return "true";

      case "int32":
        return "3";

      case "int64":
        return "3";

      case "decimal":
        return "3.5";

      case "uuid":
        return "00000000-0000-4000-8000-000000000003";

      case "date":
        return "2025-01-03";

      case "datetime":
        return "2025-01-03T00%3A00%3A00%2B00%3A00";
    }
  }
}
