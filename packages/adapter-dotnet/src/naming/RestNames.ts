/** `Wallet` -> `wallet`, `LedgerEntry` -> `ledger-entry`: lower case words joined by hyphens. */
export function toKebabCase(typeName: string): string {
  return typeName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/** The route segment of an entity's collection: `ledger-entrys` for `LedgerEntry`, naively pluralized. */
export function collectionSegment(typeName: string): string {
  return `${toKebabCase(typeName)}s`;
}

/** The route of an entity's collection, for example `/wallets`. */
export function collectionPath(typeName: string): string {
  return `/${collectionSegment(typeName)}`;
}

/** The OpenAPI tag of an entity's operations, for example `wallets`. */
export function endpointTag(typeName: string): string {
  return collectionSegment(typeName);
}

/** `CreateWallet`: the operation name of the create endpoint. */
export function createEndpointName(typeName: string): string {
  return `Create${typeName}`;
}

/** `GetWalletById`: the operation name of the get-by-id endpoint. */
export function getByIdEndpointName(typeName: string): string {
  return `Get${typeName}ById`;
}

/** `MapWalletEndpoints`: the extension method that maps both endpoints. */
export function mapEndpointsMethodName(typeName: string): string {
  return `Map${typeName}Endpoints`;
}
