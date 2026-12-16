/**
 * The message of the failure an in-memory repository reports when an identifier
 * is already stored. It names the entity type only, never the identifier.
 */
export function alreadyExistsMessage(typeName: string): string {
  return `${typeName} already exists.`;
}

/**
 * The message of the failure an in-memory repository reports when asked to
 * filter by a field the entity does not have. The Core validator rejects such a
 * request first, so this is a programming error, and it never names the field.
 */
export const UNKNOWN_FILTER_FIELD_MESSAGE = "Unknown filter field.";
