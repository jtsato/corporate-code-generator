/**
 * The decisions behind the update, partial update and delete of an entity
 * (ADR-110). A partial update carries, for every mutable attribute, a flag
 * saying the client supplied it: an omitted attribute stays as it is, a
 * supplied one is replaced, and `null` is a supplied value.
 */

/** `BalanceProvided` for the generated property `Balance`. */
export function providedName(propertyName: string): string {
  return `${propertyName}Provided`;
}

/** Holds only when the client supplied the attribute and the presence check fails for what it supplied. */
export function suppliedCondition(source: string, propertyName: string, presence: string): string {
  return `${source}.${providedName(propertyName)} && ${presence}`;
}

/**
 * Holds when the client supplied no attribute at all. An entity with no mutable
 * attribute has nothing to patch, so every partial update of it is empty.
 */
export function nothingSuppliedCondition(source: string, propertyNames: readonly string[]): string {
  if (propertyNames.length === 0) return "true";

  const flags = propertyNames.map((name) => `${source}.${providedName(name)}`);

  return flags.length === 1 ? `!${flags[0]}` : `!(${flags.join(" || ")})`;
}

/** What the merged entity takes for an attribute: the supplied value when there is one, otherwise the stored one. */
export function mergedValue(propertyName: string, suppliedValue: string): string {
  return `command.${providedName(propertyName)} ? ${suppliedValue} : current.${propertyName}`;
}
