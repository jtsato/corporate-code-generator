import { pluralize } from "@corporate-code-generator/core";

/** `Wallet` -> `wallet`, `LedgerEntry` -> `ledger-entry`: lower case words joined by hyphens. */
export function toKebabCase(typeName: string): string {
  return typeName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/** The route segment of an entity's collection. */
export function collectionSegment(typeName: string, override?: string): string {
  return toKebabCase(pluralize(typeName, override));
}

/** The route of an entity's collection, for example `/wallets`. */
export function collectionPath(typeName: string, override?: string): string {
  return `/${collectionSegment(typeName, override)}`;
}

/** The OpenAPI tag of an entity's operations, for example `wallets`. */
export function endpointTag(typeName: string, override?: string): string {
  return collectionSegment(typeName, override);
}

/** `CreateWallet`: the operation name of the create endpoint. */
export function createEndpointName(typeName: string): string {
  return `Create${typeName}`;
}

/** `GetWalletById`: the operation name of the get-by-id endpoint. */
export function getByIdEndpointName(typeName: string): string {
  return `Get${typeName}ById`;
}

/** `GetWalletPage`: the operation name of the get-page endpoint. */
export function getPageEndpointName(typeName: string): string {
  return `Get${typeName}Page`;
}

/** `UpdateWallet`: the operation name of the full replacement endpoint. */
export function updateEndpointName(typeName: string): string {
  return `Update${typeName}`;
}

/** `PatchWallet`: the operation name of the partial update endpoint. */
export function patchEndpointName(typeName: string): string {
  return `Patch${typeName}`;
}

/** `DeleteWallet`: the operation name of the delete endpoint. */
export function deleteEndpointName(typeName: string): string {
  return `Delete${typeName}`;
}

/** `GetDeletedWalletById`: the operation name of the deleted-by-id endpoint. */
export function getDeletedByIdEndpointName(typeName: string): string {
  return `GetDeleted${typeName}ById`;
}

/** `GetDeletedWalletPage`: the operation name of the deleted-page endpoint. */
export function getDeletedPageEndpointName(typeName: string): string {
  return `GetDeleted${typeName}Page`;
}

/** `RestoreWallet`: the operation name of the restore endpoint. */
export function restoreEndpointName(typeName: string): string {
  return `Restore${typeName}`;
}

/** `GetOrderPageByCustomer`: the operation name of the endpoint that lists the children of one parent. */
export function getPageByRelationshipEndpointName(typeName: string, segment: string): string {
  return `Get${typeName}PageBy${segment}`;
}

/** `MapWalletEndpoints`: the extension method that maps both endpoints. */
export function mapEndpointsMethodName(typeName: string): string {
  return `Map${typeName}Endpoints`;
}

/** The path of the OpenAPI document `MapOpenApi` serves for the default document name. */
export const OPEN_API_DOCUMENT_PATH = "/openapi/v1.json";

/** The liveness probe path `MapHealthEndpoints` serves (ADR-108). */
export const HEALTH_LIVE_PATH = "/health-check/live";

/** The readiness probe path `MapHealthEndpoints` serves (ADR-108). */
export const HEALTH_READY_PATH = "/health-check/ready";

/** `/wallets/{id}`: the route template of an entity's get-by-id endpoint. */
export function getByIdPath(typeName: string, override?: string): string {
  return `${collectionPath(typeName, override)}/{id}`;
}

/** `/wallets/deleted`: the route of the deleted-only collection endpoint. */
export function deletedCollectionPath(typeName: string, override?: string): string {
  return `${collectionPath(typeName, override)}/deleted`;
}

/** `/wallets/deleted/{id}`: the route of the deleted-by-id endpoint. */
export function deletedByIdPath(typeName: string, override?: string): string {
  return `${deletedCollectionPath(typeName, override)}/{id}`;
}

/** `/wallets/{id}/restore`: the route of the restore endpoint. */
export function restorePath(typeName: string, override?: string): string {
  return `${getByIdPath(typeName, override)}/restore`;
}

/**
 * The route that lists the children of one parent: `/customers/{id}/orders`, or
 * `/customers/{id}/relationships/billing-customer/orders` when the child has
 * several relationships to the same parent and a qualifier tells them apart.
 */
export function relationshipCollectionPath(parentPath: string, childPath: string, qualifier?: string): string {
  return `${parentPath}/{id}${qualifier === undefined ? "" : `/relationships/${qualifier}`}${childPath}`;
}
