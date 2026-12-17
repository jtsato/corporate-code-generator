import { describe, expect, it } from "vitest";

import {
  mergedValue,
  nothingSuppliedCondition,
  providedName,
  suppliedCondition,
} from "../src/rules/CrudRules.js";

describe("CrudRules", () => {
  it("names the flag that says the client supplied an attribute after its generated property", () => {
    expect(providedName("Balance")).toBe("BalanceProvided");
  });

  it("holds a presence failure only for an attribute the client supplied", () => {
    expect(suppliedCondition("command", "Balance", "command.Balance is null")).toBe(
      "command.BalanceProvided && command.Balance is null",
    );
  });

  it("holds when no attribute was supplied, for one, several and no attribute", () => {
    expect(nothingSuppliedCondition("command", ["Balance"])).toBe("!command.BalanceProvided");
    expect(nothingSuppliedCondition("command", ["Label", "Note"])).toBe(
      "!(command.LabelProvided || command.NoteProvided)",
    );
    expect(nothingSuppliedCondition("command", [])).toBe("true");
  });

  it("merges the supplied value over the stored one", () => {
    expect(mergedValue("Balance", "command.Balance!.Value")).toBe(
      "command.BalanceProvided ? command.Balance!.Value : current.Balance",
    );
  });
});
