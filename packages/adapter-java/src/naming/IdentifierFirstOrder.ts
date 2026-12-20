export interface IdentifierAwareAttribute {
  readonly identifier?: boolean;
}

/**
 * Orders attribute indexes so the identifier comes first, followed by the
 * remaining attributes in their declared order. Entities without an identifier
 * keep their declared order.
 */
export function identifierFirstIndexes(
  attributes: readonly IdentifierAwareAttribute[],
): readonly number[] {
  const identifierIndex = attributes.findIndex((attribute) => attribute.identifier === true);
  if (identifierIndex < 0) return attributes.map((_, index) => index);
  return [
    identifierIndex,
    ...attributes
      .map((_, index) => index)
      .filter((index) => index !== identifierIndex),
  ];
}

/**
 * Orders values aligned with attributes so the identifier value comes first,
 * followed by the remaining values in their declared order. Extra trailing
 * values beyond the attribute count are preserved.
 */
export function identifierFirstValues<T>(
  attributes: readonly IdentifierAwareAttribute[],
  values: readonly T[],
): readonly T[] {
  return [
    ...identifierFirstIndexes(attributes).map((index) => values[index]!),
    ...values.slice(attributes.length),
  ];
}
