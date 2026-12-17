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
});
