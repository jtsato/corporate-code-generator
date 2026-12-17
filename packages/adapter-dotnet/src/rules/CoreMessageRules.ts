/**
 * Message keys and default texts of the generated Core's validation and
 * not-found failures. A key is a stable identifier an outer layer can localize;
 * the default text is only what the exception carries without localization.
 * Neither ever contains a value from the request.
 */
export const VALIDATION_MESSAGE_KEY = "common.error.invalid-request";

export const VALIDATION_DEFAULT_MESSAGE = "Invalid request.";

export const IDENTIFIER_REQUIRED_MESSAGE_KEY = "common.identifier.required";

export const IDENTIFIER_REQUIRED_DEFAULT_MESSAGE = "Identifier is required.";

/** `wallet.balance.required` for attribute `balance` of entity type `Wallet`. */
export function requiredMessageKey(typeName: string, attributeName: string): string {
  return `${typeName.toLowerCase()}.${attributeName}.required`;
}

/** `Balance is required.` for the generated property `Balance`. */
export function requiredDefaultMessage(propertyName: string): string {
  return `${propertyName} is required.`;
}

/** `wallet.not-found` for entity type `Wallet`. */
export function notFoundMessageKey(typeName: string): string {
  return `${typeName.toLowerCase()}.not-found`;
}

/** `Wallet was not found.`; it never names the identifier that was looked up. */
export function notFoundDefaultMessage(typeName: string): string {
  return `${typeName} was not found.`;
}

/** What an empty partial update is rejected with: no attribute was supplied (ADR-110). */
export const PATCH_EMPTY_MESSAGE_KEY = "common.patch.field.required";

export const PATCH_EMPTY_DEFAULT_MESSAGE = "At least one field must be provided.";

/** The field an empty partial update is reported under, as the Java Golden Path does. */
export const PATCH_EMPTY_FIELD = "command";
