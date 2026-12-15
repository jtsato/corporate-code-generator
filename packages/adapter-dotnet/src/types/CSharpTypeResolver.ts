import type { PrimitiveType } from "@corporate-code-generator/core";

export class CSharpTypeResolver {
  public resolve(type: PrimitiveType): string {
    switch (type) {
      case "string":
        return "string";

      case "boolean":
        return "bool";

      case "int32":
        return "int";

      case "int64":
        return "long";

      case "decimal":
        return "decimal";

      case "uuid":
        return "Guid";

      case "date":
        return "DateOnly";

      case "datetime":
        return "DateTimeOffset";
    }
  }
}
