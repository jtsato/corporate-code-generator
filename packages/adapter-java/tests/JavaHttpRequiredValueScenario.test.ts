import { describe, expect, it } from "vitest";
import type { Attribute, Entity } from "@corporate-code-generator/core";
import { createJavaHttpCreateTestModel } from "../src/transformers/createJavaHttpCreateTestModel.js";
import { createJavaHttpUpdateTestModel } from "../src/transformers/createJavaHttpUpdateTestModel.js";

const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };
const entity = (attributes: readonly Attribute[]): Entity => ({ name: "Note", attributes });

describe("HTTP create and update tests of optional attributes", () => {
  const allOptional = entity([id, { name: "text", type: "string" }, { name: "priority", type: "int32" }]);
  const lateRequired = entity([id, { name: "text", type: "string" }, { name: "priority", type: "int32", required: true }]);
  const firstRequired = entity([id, { name: "text", type: "string", required: true }, { name: "priority", type: "int32" }]);

  it("omits the null and missing value scenarios when no attribute is required", () => {
    expect(createJavaHttpCreateTestModel(allOptional, "io.example").hasRequiredValueScenario).toBe(false);
    expect(createJavaHttpUpdateTestModel(allOptional, "io.example").hasRequiredValueScenario).toBe(false);
  });

  it("nulls the first required attribute of the create payload, not an optional one", () => {
    const model = createJavaHttpCreateTestModel(lateRequired, "io.example");

    expect(model.hasRequiredValueScenario).toBe(true);
    expect(model.nullValuePayloadExpression).toContain('\\"priority\\":null');
    expect(model.nullValuePayloadExpression).toContain('\\"text\\":\\"sample\\"');
  });

  it("omits the first required attribute from the update payload, not an optional one", () => {
    const model = createJavaHttpUpdateTestModel(lateRequired, "io.example");

    expect(model.hasRequiredValueScenario).toBe(true);
    expect(model.missingValuePayloadExpression).toContain('\\"text\\"');
    expect(model.missingValuePayloadExpression).not.toContain("priority");
  });

  it("keeps targeting the first attribute when it is required", () => {
    const create = createJavaHttpCreateTestModel(firstRequired, "io.example");
    const update = createJavaHttpUpdateTestModel(firstRequired, "io.example");

    expect(create.nullValuePayloadExpression).toContain('\\"text\\":null');
    expect(update.missingValuePayloadExpression).not.toContain("text");
    expect(update.missingValuePayloadExpression).toContain("priority");
  });
});
