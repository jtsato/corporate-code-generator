import { describe, expect, it } from "vitest";

import { SemanticValidator, type ApplicationModel } from "../src/index.js";

describe("SemanticValidator unique group canonical form", () => {
  it("does not treat groups whose names concatenate to the same text as equivalent", () => {
    const attribute = (name: string) => ({ name, type: "string" as const, required: true, identifier: false });
    const model: ApplicationModel = {
      schemaVersion: "1.0",
      name: "svc",
      entities: [{
        name: "Thing",
        attributes: ["ab", "c", "a", "bc"].map(attribute),
        uniqueGroups: [["ab", "c"], ["a", "bc"]],
      }],
    };

    expect(() => new SemanticValidator().validate(model)).not.toThrow();
  });
});
