import { describe, expect, it } from "vitest";

import type { ApplicationModel } from "@corporate-code-generator/core";

import { conflictQueryCondition } from "../src/rules/UniquenessRules.js";
import { DotNetApplicationTransformer } from "../src/transformers/DotNetApplicationTransformer.js";

type Attribute = ApplicationModel["entities"][number]["attributes"][number];

const id = { name: "id", type: "uuid", required: true, identifier: true } as const;
const code = { name: "code", type: "string", required: true, identifier: false } as const;
const note = { name: "note", type: "string", required: false, identifier: false } as const;
const sku = { name: "sku", type: "string", required: true, identifier: false, unique: true } as const;

const storedId = "new Guid(\"00000000-0000-4000-8000-000000000001\")";
const otherId = "new Guid(\"00000000-0000-4000-8000-000000000002\")";

function uniquenessOf(
  attributes: readonly Attribute[],
  uniqueGroups: readonly (readonly string[])[],
  persistence: "memory" | "efcore" = "memory",
) {
  return new DotNetApplicationTransformer().transform({
    schemaVersion: "1.0",
    name: "wallet-service",
    namespace: "io.github.jtsato.walletservice",
    entities: [{ name: "Item", attributes: [...attributes], uniqueGroups }],
  }, persistence).entities[0]!.uniqueness;
}

const valuesOf = (initializers: readonly { readonly name: string; readonly value: string }[]) =>
  Object.fromEntries(initializers.map(({ name, value }) => [name, value]));

describe("uniqueness scenarios with the identifier in a group", () => {
  it("gives the candidate another identifier even when the group repeats it", () => {
    const [group] = uniquenessOf([id, code], [["id", "code"]]).conflictTests;

    expect(group!.methodName).toBe("RejectsADuplicateGroup1");
    expect(valuesOf(group!.candidateInitializers)).toEqual({ Id: otherId, Code: "\"sample\"" });
  });

  it("sends another identifier in the HTTP conflict request", () => {
    const [test] = uniquenessOf([id, code], [["id", "code"]]).httpConflictTests;

    expect(JSON.parse(test!.requestBody)).toEqual({ id: "00000000-0000-4000-8000-000000000002", code: "sample" });
  });
});

describe("uniqueness scenarios the repository accepts", () => {
  it("repeats only one member of a group for a partial match", () => {
    const partial = uniquenessOf([id, note, code], [["note", "code"]]).acceptTests[0]!;

    expect(partial.methodName).toBe("AcceptsAPartialMatchOfGroup1");
    expect(valuesOf(partial.candidateInitializers)).toEqual({ Id: otherId, Note: "\"sample\"", Code: "\"sample-2\"" });
  });

  it("leaves the optional member of a group absent and reports no field", () => {
    const absent = uniquenessOf([id, code, note], [["code", "note"]]).acceptTests
      .find((test) => test.methodName === "AcceptsAnAbsentMemberOfGroup1")!;

    expect(valuesOf(absent.storedInitializers)).toEqual({ Id: storedId, Code: "\"sample\"", Note: "null" });
    expect(valuesOf(absent.candidateInitializers)).toEqual({ Id: otherId, Code: "\"sample\"", Note: "null" });
    expect(absent.fieldsLiteral).toBe("");
  });

  it("expects no acceptance for an absent member when another member is unique on its own", () => {
    const names = uniquenessOf([id, note, sku], [["note", "sku"]]).acceptTests.map((test) => test.methodName);

    expect(names).toEqual(["AcceptsAPartialMatchOfGroup1"]);
  });
});

describe("uniqueness conditions", () => {
  it("compares against the active entities in memory", () => {
    const [check] = uniquenessOf([id, sku], []).checks;

    expect(check!.condition).toBe("activeOthers.Any(other => other.Sku == candidate.Sku)");
    expect(check).not.toHaveProperty("queryCondition");
  });

  it("compares against the queried entities with EF Core", () => {
    const [check] = uniquenessOf([id, sku], [], "efcore").checks;

    expect(check!.condition).toBe("others.Any(other => other.Sku == candidate.Sku)");
    expect(check!.queryCondition).toBe("await others.AnyAsync(other => other.Sku == candidate.Sku, cancellationToken)");
  });

  it("guards the optional members of the asynchronous query", () => {
    const condition = conflictQueryCondition([
      { attribute: "note", property: "Note", required: false },
      { attribute: "sku", property: "Sku", required: true },
    ]);

    expect(condition).toBe("candidate.Note is not null && "
      + "await others.AnyAsync(other => other.Note == candidate.Note && other.Sku == candidate.Sku, cancellationToken)");
  });
});
