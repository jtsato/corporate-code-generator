import { pluralize } from "@corporate-code-generator/core";

export function toTypeScriptTypeName(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new Error("TypeScript type name source must not be empty.");
  const parts = trimmed.split(/[\s._-]+/).filter((part) => part.length > 0);
  const result = parts.map((part) => part[0]?.toUpperCase() + part.slice(1)).join("");
  if (!/^[A-Z][A-Za-z0-9]*$/.test(result)) {
    throw new Error(`Cannot derive a valid TypeScript type name from '${value}'.`);
  }
  return result;
}

export function toTypeScriptPropertyName(value: string): string {
  const typeName = toTypeScriptTypeName(value);
  return `${typeName[0]?.toLowerCase() ?? ""}${typeName.slice(1)}`;
}

export function toKebabCaseName(value: string): string {
  return toTypeScriptTypeName(value)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

export function toPluralKebabCaseName(value: string, override?: string): string {
  return toKebabCaseName(pluralize(value, override));
}

/**
 * Relational identifiers are snake_case by convention on PostgreSQL, where an
 * unquoted mixed-case identifier is folded to lower case anyway. Deriving the
 * column name here keeps the generated entity from depending on that folding.
 */
export function toSnakeCaseName(value: string): string {
  return toKebabCaseName(value).replaceAll("-", "_");
}

export function toRestCollectionPath(entityName: string, override?: string): string {
  return `/${toPluralKebabCaseName(entityName, override)}`;
}
