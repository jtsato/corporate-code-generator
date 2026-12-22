import type { PrimitiveType } from "@corporate-code-generator/core";

/**
 * A fixed C# literal of each primitive type, used by the generated unit tests.
 * Fixed on purpose: a test input must not depend on the clock, on randomness or
 * on the machine that generated it.
 */
export class CSharpSampleValueResolver {
  public resolve(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample\"";

      case "boolean":
        return "true";

      case "int32":
        return "1";

      case "int64":
        return "1L";

      case "decimal":
        return "1.5m";

      case "uuid":
        return "new Guid(\"00000000-0000-4000-8000-000000000001\")";

      case "date":
        return "new DateOnly(2025, 1, 1)";

      case "datetime":
        return "new DateTimeOffset(2025, 1, 1, 0, 0, 0, TimeSpan.Zero)";
    }
  }

  /**
   * A second fixed literal of each type, different from the first, so a test can
   * hold two entities that differ in every attribute.
   */
  public resolveSecond(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample-2\"";

      case "boolean":
        return "false";

      case "int32":
        return "2";

      case "int64":
        return "2L";

      case "decimal":
        return "2.5m";

      case "uuid":
        return "new Guid(\"00000000-0000-4000-8000-000000000002\")";

      case "date":
        return "new DateOnly(2025, 1, 2)";

      case "datetime":
        return "new DateTimeOffset(2025, 1, 2, 0, 0, 0, TimeSpan.Zero)";
    }
  }

  /** A third fixed literal, for the parent a relationship test stores, deletes and restores on its own. */
  public resolveThird(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "\"sample-3\"";

      case "boolean":
        return "true";

      case "int32":
        return "3";

      case "int64":
        return "3L";

      case "decimal":
        return "3.5m";

      case "uuid":
        return "new Guid(\"00000000-0000-4000-8000-000000000003\")";

      case "date":
        return "new DateOnly(2025, 1, 3)";

      case "datetime":
        return "new DateTimeOffset(2025, 1, 3, 0, 0, 0, TimeSpan.Zero)";
    }
  }
}
