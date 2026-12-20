import { pluralize } from "@corporate-code-generator/core";

/**
 * A name the .NET Golden Path can turn into a C# identifier by changing nothing
 * but the case of its first character. Deliberately ASCII-only: `\p{L}` would
 * make the generated file names and namespaces depend on the Unicode tables of
 * the machine running the generator.
 */
const CSHARP_NAME_PATTERN = /^[A-Za-z]\w*$/;

export function isValidCSharpName(value: string): boolean {
  return CSHARP_NAME_PATTERN.test(value);
}

/**
 * Upper-cases the first character only. `toUpperCase` is culture-invariant;
 * `toLocaleUpperCase` would turn `i` into `İ` under a Turkish locale.
 */
export function toCSharpName(value: string): string {
  if (!isValidCSharpName(value)) {
    throw new Error(`'${value}' is not a valid C# name.`);
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Each dot-separated segment of `application.namespace`, by the same rule. */
export function toCSharpRootNamespace(namespace: string): string {
  return namespace.split(".").map(toCSharpName).join(".");
}

/** The `Domains/<Feature>` segment of an entity. */
export function toFeatureName(typeName: string, override?: string): string {
  return toCSharpName(pluralize(typeName, override));
}
