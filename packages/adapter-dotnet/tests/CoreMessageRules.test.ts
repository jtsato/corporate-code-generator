import { describe, expect, it } from "vitest";

import {
  IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
  IDENTIFIER_REQUIRED_MESSAGE_KEY,
  PATCH_EMPTY_DEFAULT_MESSAGE,
  PATCH_EMPTY_FIELD,
  PATCH_EMPTY_MESSAGE_KEY,
  VALIDATION_DEFAULT_MESSAGE,
  VALIDATION_MESSAGE_KEY,
  notFoundDefaultMessage,
  notFoundMessageKey,
  requiredDefaultMessage,
  requiredMessageKey,
} from "../src/rules/CoreMessageRules.js";

describe("CoreMessageRules", () => {
  it("declares the summary and identifier messages", () => {
    expect([
      VALIDATION_MESSAGE_KEY,
      VALIDATION_DEFAULT_MESSAGE,
      IDENTIFIER_REQUIRED_MESSAGE_KEY,
      IDENTIFIER_REQUIRED_DEFAULT_MESSAGE,
    ]).toEqual([
      "common.error.invalid-request",
      "Invalid request.",
      "common.identifier.required",
      "Identifier is required.",
    ]);
  });

  it("declares the key, text and field an empty partial update is rejected with, as the Java Golden Path does", () => {
    expect([PATCH_EMPTY_MESSAGE_KEY, PATCH_EMPTY_DEFAULT_MESSAGE, PATCH_EMPTY_FIELD]).toEqual([
      "common.patch.field.required",
      "At least one field must be provided.",
      "command",
    ]);
  });

  it("builds the required key from the lower-cased type name and the model attribute name", () => {
    expect(requiredMessageKey("Wallet", "balance")).toBe("wallet.balance.required");
    expect(requiredMessageKey("LedgerEntry", "unitPrice")).toBe("ledgerentry.unitPrice.required");
  });

  it("builds the required text from the generated property name", () => {
    expect(requiredDefaultMessage("Balance")).toBe("Balance is required.");
  });

  it("builds the not-found key and text from the type name, without any identifier", () => {
    expect(notFoundMessageKey("LedgerEntry")).toBe("ledgerentry.not-found");
    expect(notFoundDefaultMessage("LedgerEntry")).toBe("LedgerEntry was not found.");
  });
});
