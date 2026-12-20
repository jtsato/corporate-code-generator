function isSystem(namespace: string): boolean {
  return namespace === "System" || namespace.startsWith("System.");
}

function compareOrdinal(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

/**
 * The `using` order generated files follow: `System` namespaces first, every
 * other namespace after them, each group in ordinal order, with duplicates
 * removed. Several entities import the same framework namespace once. The
 * comparator compares UTF-16 code units, which is the ordinal order.
 */
export function orderUsings(namespaces: readonly string[]): readonly string[] {
  const unique = [...new Set(namespaces)];

  return [
    ...unique.filter(isSystem).sort(compareOrdinal),
    ...unique.filter((namespace) => !isSystem(namespace)).sort(compareOrdinal),
  ];
}
