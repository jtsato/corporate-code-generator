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
}
