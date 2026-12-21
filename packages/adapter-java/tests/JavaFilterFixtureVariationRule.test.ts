import { describe, expect, it } from "vitest";
import type { Attribute, Entity } from "@corporate-code-generator/core";
import { selectVaryingFixtureAttributes } from "../src/rules/JavaFilterFixtureVariationRule.js";
import { createJavaHttpFilterTestModel } from "../src/transformers/createJavaHttpFilterTestModel.js";
import { createJavaQuerydslFilterPersistenceTestModel } from "../src/transformers/createJavaQuerydslFilterPersistenceTestModel.js";
import { createJavaFilteredPagingPersistenceTestModel } from "../src/transformers/createJavaFilteredPagingPersistenceTestModel.js";

const id: Attribute = { name: "id", type: "uuid", required: true, identifier: true };
const priority: Attribute = { name: "priority", type: "int32", required: true };
const code: Attribute = { name: "code", type: "string", required: true };
const label: Attribute = { name: "label", type: "string", required: true };

function entity(attributes: readonly Attribute[], uniqueGroups?: readonly (readonly string[])[]): Entity {
  return { name: "Item", attributes, ...(uniqueGroups === undefined ? {} : { uniqueGroups }) };
}

describe("selectVaryingFixtureAttributes", () => {
  it("varies only the driver when nothing is unique", () => {
    const item = entity([id, priority, code, label]);
    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority]);
  });

  it("varies every unique attribute in addition to the driver", () => {
    const unique = { ...label, unique: true };
    const second = { ...code, unique: true };
    const item = entity([id, priority, second, unique]);

    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority, second, unique]);
  });

  it("varies the first member of a composite group that does not contain the driver", () => {
    const item = entity([id, priority, code, label], [["code", "label"]]);
    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority, code]);
  });

  it("leaves a composite group alone when the driver is one of its members", () => {
    const item = entity([id, priority, code, label], [["priority", "label"]]);
    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority]);
  });

  it("leaves a composite group alone when a unique member already varies", () => {
    const unique = { ...label, unique: true };
    const item = entity([id, priority, code, unique], [["code", "label"]]);
    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority, unique]);
  });

  it("handles several groups independently and ignores unknown member names", () => {
    const item = entity([id, priority, code, label], [["missing"], ["code", "label"], ["label", "code"]]);
    expect([...selectVaryingFixtureAttributes(item, priority)]).toEqual([priority, code]);
  });
});

describe("filter and paging fixtures of unique attributes", () => {
  const uniqueEntity = entity([id, priority, code, { ...label, unique: true }]);
  const groupEntity = entity([id, priority, code, label], [["code", "label"]]);
  const builders = {
    http: (item: Entity) => createJavaHttpFilterTestModel(item, "io.example").records.slice(0, 3),
    querydsl: (item: Entity) => createJavaQuerydslFilterPersistenceTestModel(item, "io.example").records.slice(0, 3),
    paging: (item: Entity) => createJavaFilteredPagingPersistenceTestModel(item, "io.example").records.slice(0, 3),
  };

  it.each(Object.entries(builders))("gives a unique non-driver attribute a distinct value per row (%s)", (_name, build) => {
    const rows = build(uniqueEntity).map((record) => record.constructorArguments);

    expect(rows.map((row) => row[3])).toEqual(['"sample"', '"sample-2"', '"sample-3"']);
    expect(rows.map((row) => row[2])).toEqual(['"sample"', '"sample"', '"sample"']);
  });

  it.each(Object.entries(builders))("gives a composite group outside the driver a distinct tuple per row (%s)", (_name, build) => {
    const rows = build(groupEntity).map((record) => record.constructorArguments);

    expect(rows.map((row) => row[2])).toEqual(['"sample"', '"sample-2"', '"sample-3"']);
    expect(rows.map((row) => row[3])).toEqual(['"sample"', '"sample"', '"sample"']);
  });

  it.each(Object.entries(builders))("keeps the single driver variation for entities without uniqueness (%s)", (_name, build) => {
    const rows = build(entity([id, priority, code, label])).map((record) => record.constructorArguments);

    expect(rows.map((row) => row[1])).toEqual(["42", "43", "44"]);
    expect(rows.map((row) => row[2])).toEqual(['"sample"', '"sample"', '"sample"']);
  });
});
