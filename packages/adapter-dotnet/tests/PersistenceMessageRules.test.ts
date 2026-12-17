import { describe, expect, it } from "vitest";

import { UNKNOWN_FIELD_MESSAGE, alreadyExistsMessage } from "../src/rules/PersistenceMessageRules.js";

describe("PersistenceMessageRules", () => {
  it("builds the duplicate-identifier text from the type name, without any identifier", () => {
    expect(alreadyExistsMessage("Wallet")).toBe("Wallet already exists.");
    expect(alreadyExistsMessage("LedgerEntry")).toBe("LedgerEntry already exists.");
  });

  it("declares the unknown-field text without naming the field", () => {
    expect(UNKNOWN_FIELD_MESSAGE).toBe("Unknown field.");
  });
});
