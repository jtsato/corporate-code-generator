function isSystem(namespace: string): boolean {
  return namespace === "System" || namespace.startsWith("System.");
}

/**
 * The `using` order generated files follow: `System` namespaces first, every
 * other namespace after them, each group in ordinal order, with duplicates
 * removed. Several entities import the same framework namespace once. The
 * default `sort` compares UTF-16 code units, which is the ordinal order.
 */
export function orderUsings(namespaces: readonly string[]): readonly string[] {
  const unique = [...new Set(namespaces)];

  return [
    ...unique.filter(isSystem).sort(),
    ...unique.filter((namespace) => !isSystem(namespace)).sort(),
  ];
}
