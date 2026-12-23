import { describe, expect, it } from "vitest";

import { lockOrder, type LockedEntity } from "../src/rules/RelationshipLockOrderRules.js";

function entity(featureName: string, ...parents: readonly LockedEntity[]): LockedEntity {
  return { featureName, relationships: parents.map((target) => ({ target })) };
}

function namesOf(entities: readonly LockedEntity[]): readonly string[] {
  return lockOrder(entities).map(({ featureName }) => featureName);
}

function permutations<T>(values: readonly T[]): readonly (readonly T[])[] {
  return values.length < 2
    ? [values]
    : values.flatMap((value, index) => permutations(values.filter((_, other) => other !== index)).map((rest) => [value, ...rest]));
}

describe("lockOrder", () => {
  it("puts a child before its parents, whatever the declaration order", () => {
    const region = entity("Regions");
    const customer = entity("Customers", region);
    const order = entity("Orders", customer, customer, region);

    for (const declared of permutations([region, customer, order])) {
      expect(namesOf(declared)).toEqual(["Orders", "Customers", "Regions"]);
    }
  });

  it("is one list where comparing tables two by two would go round in a circle", () => {
    // Alpha before Bravo and Bravo before Charlie by name, but Charlie before Alpha as its child.
    const alpha = entity("Alpha");
    const bravo = entity("Bravo");
    const charlie = entity("Charlie", alpha);

    for (const declared of permutations([alpha, bravo, charlie])) {
      expect(namesOf(declared)).toEqual(["Bravo", "Charlie", "Alpha"]);
    }
  });

  it("takes the free tables by table name and returns the entities it was given", () => {
    const entities = [entity("OrderItems"), entity("Zones"), entity("Orders")];

    expect(lockOrder(entities)).toEqual([entities[0], entities[2], entities[1]]);
    expect(lockOrder([])).toEqual([]);
  });

  it("rejects a cycle, which Core never lets through", () => {
    const first = { featureName: "First", relationships: [] as { target: LockedEntity }[] };
    const second = entity("Second", first);
    first.relationships.push({ target: second });

    expect(() => lockOrder([first, second])).toThrow("The relationships form a cycle, so their tables have no lock order.");
  });
});
