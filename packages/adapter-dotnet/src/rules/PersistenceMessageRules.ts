/**
 * The message of the failure an in-memory repository reports when an identifier
 * is already stored. It names the entity type only, never the identifier.
 */
export function alreadyExistsMessage(typeName: string): string {
  return `${typeName} already exists.`;
}
