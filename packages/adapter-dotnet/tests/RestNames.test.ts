import { describe, expect, it } from "vitest";

import {
  collectionPath,
  collectionSegment,
  createEndpointName,
  deleteEndpointName,
  endpointTag,
  getByIdEndpointName,
  getByIdPath,
  getPageEndpointName,
  mapEndpointsMethodName,
  patchEndpointName,
  updateEndpointName,
  HEALTH_LIVE_PATH,
  HEALTH_READY_PATH,
  OPEN_API_DOCUMENT_PATH,
  toKebabCase,
} from "../src/naming/RestNames.js";

describe("RestNames", () => {
  it.each([
    ["Wallet", "wallet"],
    ["LedgerEntry", "ledger-entry"],
    ["Order2Item", "order2-item"],
    ["A", "a"],
    ["Item_Type", "item_type"],
  ])("writes the type name %s in kebab case as %s", (typeName, expected) => {
    expect(toKebabCase(typeName)).toBe(expected);
  });

  it("builds the collection segment, route and tag from the kebab-case type name, naively pluralized", () => {
    expect(collectionSegment("LedgerEntry")).toBe("ledger-entrys");
    expect(collectionPath("LedgerEntry")).toBe("/ledger-entrys");
    expect(endpointTag("LedgerEntry")).toBe("ledger-entrys");
    expect(collectionPath("Wallet")).toBe("/wallets");
  });

  it("names the route template of the get-by-id endpoint and the OpenAPI document path", () => {
    expect(getByIdPath("Wallet")).toBe("/wallets/{id}");
    expect(getByIdPath("LedgerEntry")).toBe("/ledger-entrys/{id}");
    expect(OPEN_API_DOCUMENT_PATH).toBe("/openapi/v1.json");
    expect(HEALTH_LIVE_PATH).toBe("/health-check/live");
    expect(HEALTH_READY_PATH).toBe("/health-check/ready");
  });

  it("names the operations and the mapping method after the type name", () => {
    expect(createEndpointName("Wallet")).toBe("CreateWallet");
    expect(getByIdEndpointName("Wallet")).toBe("GetWalletById");
    expect(getPageEndpointName("Wallet")).toBe("GetWalletPage");
    expect(updateEndpointName("Wallet")).toBe("UpdateWallet");
    expect(patchEndpointName("Wallet")).toBe("PatchWallet");
    expect(deleteEndpointName("Wallet")).toBe("DeleteWallet");
    expect(mapEndpointsMethodName("Wallet")).toBe("MapWalletEndpoints");
  });
});
