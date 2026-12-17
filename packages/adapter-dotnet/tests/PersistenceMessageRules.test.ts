import { describe, expect, it } from "vitest";

import {
  CONFLICT_FIELD_DEFAULT_MESSAGE,
  CONFLICT_FIELD_MESSAGE_KEY,
  UNKNOWN_FIELD_MESSAGE,
  alreadyExistsMessage,
  alreadyExistsMessageKey,
} from "../src/rules/PersistenceMessageRules.js";

describe("PersistenceMessageRules", () => {
  it("builds the duplicate-identifier text from the type name, without any identifier", () => {
    expect(alreadyExistsMessage("Wallet")).toBe("Wallet already exists.");
    expect(alreadyExistsMessage("LedgerEntry")).toBe("LedgerEntry already exists.");
  });

  it("keys the conflict by the lower-case type name and shares one key and text for every conflicting field", () => {
    expect(alreadyExistsMessageKey("Wallet")).toBe("wallet.already-exists");
    expect(alreadyExistsMessageKey("LedgerEntry")).toBe("ledgerentry.already-exists");
    expect(CONFLICT_FIELD_MESSAGE_KEY).toBe("common.conflict.value.duplicate");
    expect(CONFLICT_FIELD_DEFAULT_MESSAGE).toBe("Value is already in use.");
  });

  it("declares the unknown-field text without naming the field", () => {
    expect(UNKNOWN_FIELD_MESSAGE).toBe("Unknown field.");
  });
});
