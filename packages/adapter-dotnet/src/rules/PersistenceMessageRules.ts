/**
 * The message of the failure an in-memory repository reports when an identifier
 * is already stored. It names the entity type only, never the identifier.
 */
export function alreadyExistsMessage(typeName: string): string {
  return `${typeName} already exists.`;
}

/**
 * The message of the failure an in-memory repository reports when asked to
 * filter or sort by a field the entity does not have. The Core validator rejects
 * such a request first, so this is a programming error, and it never names the field.
 */
export const UNKNOWN_FIELD_MESSAGE = "Unknown field.";

/** `wallet.already-exists` for entity type `Wallet`: the key of every conflict the repository reports (ADR-114). */
export function alreadyExistsMessageKey(typeName: string): string {
  return `${typeName.toLowerCase()}.already-exists`;
}

/**
 * What each conflicting field of a conflict is reported with. One shared key,
 * because the same text is right for an attribute and for the member of a
 * composite group, and it never carries the value.
 */
export const CONFLICT_FIELD_MESSAGE_KEY = "common.conflict.value.duplicate";

export const CONFLICT_FIELD_DEFAULT_MESSAGE = "Value is already in use.";
