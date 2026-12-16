import { describe, expect, it } from "vitest";

import { REGISTRATION_METHOD } from "../src/rules/RegistrationRules.js";

describe("RegistrationRules", () => {
  it("registers every service as a singleton", () => {
    expect(REGISTRATION_METHOD).toBe("AddSingleton");
  });
});
