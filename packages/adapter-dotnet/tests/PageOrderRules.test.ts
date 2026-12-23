import { describe, expect, it } from "vitest";

import { instantTests, pageOrder } from "../src/rules/PageOrderRules.js";

describe("pageOrder", () => {
  it("keeps the insertion order in memory, whatever the identifier, and needs no database test", () => {
    const order = pageOrder("memory", "Guid");

    expect(order).toEqual({
      unsortedTest: "ReturnsThePageInInsertionOrder",
      unsortedComment: "insertion order, not the order of the identifiers",
      tiedTest: "KeepsTheInsertionOrderOfEqualValuesInBothDirections",
      tiedComment: "keep the insertion order",
      items: ["Second()", "First()"],
      replacedTest: "KeepsTheInsertionPositionOfTheReplacedEntity",
      replacedItems: ["StoredModel()", "OtherModel()"],
      tiedPages: [],
      databaseTests: [],
    });
    expect(pageOrder("memory", "bool")).toEqual(order);
  });

  it("follows the identifier in a database, and tests what only a database can get wrong", () => {
    expect(pageOrder("efcore", "Guid")).toEqual({
      unsortedTest: "ReturnsThePageInTheOrderOfTheIdentifiers",
      unsortedComment: "the order of the identifiers, not insertion order",
      tiedTest: "OrdersEqualValuesByTheIdentifierInBothDirections",
      tiedComment: "follow the identifier",
      items: ["First()", "Second()"],
      replacedTest: "KeepsThePositionOfTheReplacedEntity",
      replacedItems: ["StoredModel()", "OtherModel()"],
      tiedPages: [0, 1],
      databaseTests: [{ overflowPage: 67_108_864, overflowSize: 64 }],
    });
  });

  it("asks for a page whose offset is zero as an Int32, so a cast alone would answer the first page", () => {
    const [{ overflowPage, overflowSize }] = pageOrder("efcore", "Guid").databaseTests as [{ overflowPage: number; overflowSize: number }];

    expect((overflowPage * overflowSize) | 0).toBe(0);
    expect(overflowPage * overflowSize).toBeGreaterThan(2 ** 31);
  });

  it("puts the second sample first for a boolean identifier, because the first one is true", () => {
    const { items, replacedItems } = pageOrder("efcore", "bool");

    expect(items).toEqual(["Second()", "First()"]);
    expect(replacedItems).toEqual(["OtherModel()", "StoredModel()"]);
  });
});

describe("instantTests", () => {
  const attributes = [
    { name: "id", property: "Id", kind: "Guid" },
    { name: "dueAt", property: "DueAt", kind: "DateTime" },
    { name: "closedAt", property: "ClosedAt", kind: "DateTime" },
  ];
  const samples = [{ name: "Id", value: "FirstId" }, { name: "DueAt", value: "a" }, { name: "ClosedAt", value: "b" }];
  const secondSamples = [{ name: "Id", value: "SecondId" }, { name: "DueAt", value: "c" }, { name: "ClosedAt", value: "d" }];

  it("stores two instants in the first date and time only, one per sample", () => {
    expect(instantTests("efcore", "Id", attributes, samples, secondSamples)).toEqual([
      {
        methodName: "SortsDueAtByInstantAndReadsItInUtc",
        field: "dueAt",
        property: "DueAt",
        earlier: "new DateTimeOffset(2025, 1, 1, 1, 0, 0, TimeSpan.FromHours(3))",
        later: "new DateTimeOffset(2024, 12, 31, 23, 0, 0, TimeSpan.Zero)",
        earlierInitializers: [{ name: "Id", value: "FirstId" }, { name: "DueAt", value: "earlier" }, { name: "ClosedAt", value: "b" }],
        laterInitializers: [{ name: "Id", value: "SecondId" }, { name: "DueAt", value: "later" }, { name: "ClosedAt", value: "d" }],
      },
    ]);
  });

  it("skips an identifier that is a date and time, whose samples order the page", () => {
    const own = [{ name: "at", property: "At", kind: "DateTime" }, ...attributes];

    expect(instantTests("efcore", "At", own, samples, secondSamples).map(({ property }) => property)).toEqual(["DueAt"]);
    expect(instantTests("efcore", "At", own.slice(0, 1), samples, secondSamples)).toEqual([]);
  });

  it("has nothing to test in memory, which stores the value as it is, or without a date and time", () => {
    expect(instantTests("memory", "Id", attributes, samples, secondSamples)).toEqual([]);
    expect(instantTests("efcore", "Id", attributes.slice(0, 1), samples, secondSamples)).toEqual([]);
  });
});
