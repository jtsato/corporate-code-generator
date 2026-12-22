import { describe, expect, it } from "vitest";

import { toTableName } from "../src/naming/DatabaseNames.js";

describe("toTableName", () => {
  it.each([
    ["Wallets", "wallets"],
    ["LedgerEntries", "ledger_entries"],
    ["Order2Items", "order2_items"],
    ["APIKeys", "apikeys"],
    ["Team_Members", "team_members"],
  ])("names the table of %s", (feature, table) => {
    expect(toTableName(feature)).toBe(table);
  });
});
