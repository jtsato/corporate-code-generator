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

  /**
   * Whether the C# type is a value type, so that an absent value is `null` of
   * `T?` (`Nullable<T>`) rather than a null reference. Only `string` is a
   * reference type among the primitives.
   */
  public isValueType(type: PrimitiveType): boolean {
    return type !== "string";
  }
}
