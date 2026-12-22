/** The table of an entity, from its feature name: `LedgerEntries` -> `ledger_entries`. */
export function toTableName(featureName: string): string {
  return featureName.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
}
