import { describe, expect, it } from "vitest";

import { alreadyExistsMessage } from "../src/rules/PersistenceMessageRules.js";

describe("PersistenceMessageRules", () => {
  it("builds the duplicate-identifier text from the type name, without any identifier", () => {
    expect(alreadyExistsMessage("Wallet")).toBe("Wallet already exists.");
    expect(alreadyExistsMessage("LedgerEntry")).toBe("LedgerEntry already exists.");
  });
});
