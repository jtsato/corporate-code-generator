import { describe, expect, it } from "vitest";

import { normalizeDockerImageName } from "../src/naming/DockerImageName.js";

describe("normalizeDockerImageName", () => {
  it.each([
    ["wallet-service", "wallet-service"],
    ["Wallet_Service", "wallet-service"],
    [" Wallet---Service__API ", "wallet-service-api"],
    ["PAYMENTS.v2", "payments-v2"],
  ])("normalizes %j to %j", (value, expected) => {
    expect(normalizeDockerImageName(value)).toBe(expected);
  });

  it("does not leave separators at either end", () => {
    expect(normalizeDockerImageName("---Wallet---")).toBe("wallet");
  });

  it.each([
    ["", ""],
    ["---", ""],
    ["!!!Wallet@@@", "wallet"],
    ["A---___B...C", "a-b-c"],
    ["WALLET", "wallet"],
    ["é", ""],
    ["AéB", "a-b"],
    ["A１２B", "a-b"],
    ["A😀B", "a-b"],
    ["ABC123XYZ", "abc123xyz"],
    [`${"!".repeat(1000)}Wallet${"@".repeat(1000)}`, "wallet"],
    [`a${"!".repeat(10000)}b`, "a-b"],
  ])("preserves normalization for edge case %j", (value, expected) => {
    expect(normalizeDockerImageName(value)).toBe(expected);
  });
});
