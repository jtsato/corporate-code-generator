import { describe, expect, it } from "vitest";

import {
  isValidCSharpName,
  toCSharpName,
  toCSharpRootNamespace,
  toFeatureName,
} from "../src/naming/CSharpNames.js";

describe("toCSharpName", () => {
  it.each([
    ["id", "Id"],
    ["createdAt", "CreatedAt"],
    ["iban", "Iban"],
    ["Wallet", "Wallet"],
    ["wallet_item", "Wallet_item"],
    ["a", "A"],
    ["a0_9", "A0_9"],
    // Every C# keyword is lower case, so upper-casing the first character
    // always escapes it: this is why no keyword list is needed.
    ["class", "Class"],
  ])("upper-cases only the first character of %s", (value, expected) => {
    expect(toCSharpName(value)).toBe(expected);
  });

  it.each(["", "1x", "_x", "wallet-item", "naïve", "wallet item", "Ünder", "a١", "á", "a·b"])(
    "rejects %j",
    (value) => {
      expect(isValidCSharpName(value)).toBe(false);
      expect(() => toCSharpName(value)).toThrow(`'${value}' is not a valid C# name.`);
    },
  );
  it("rejects identifiers with non-ASCII word characters", () => {
    for (const suffix of ["٠", "١", "²", "９", "é", "Ω", "\\u200d"]) {
      expect(isValidCSharpName(`a${suffix}`)).toBe(false);
    }
  });

  it("does not depend on the locale", () => {
    expect(toCSharpName("iban")).toBe("Iban");
    expect(toCSharpName("istanbul")).toBe("Istanbul");
  });
});

describe("toCSharpRootNamespace", () => {
  it.each([
    ["io.github.jtsato.walletservice", "Io.Github.Jtsato.Walletservice"],
    ["Company.Payments", "Company.Payments"],
    ["payments", "Payments"],
  ])("derives %s as %s", (namespace, expected) => {
    expect(toCSharpRootNamespace(namespace)).toBe(expected);
  });

  it.each(["", "a..b", "a.", "a.1b"])("rejects the namespace %j", (namespace) => {
    expect(() => toCSharpRootNamespace(namespace)).toThrow("is not a valid C# name.");
  });
});

describe("toFeatureName", () => {
  it("pluralizes naively", () => {
    expect(toFeatureName("Wallet")).toBe("Wallets");
  });
});
